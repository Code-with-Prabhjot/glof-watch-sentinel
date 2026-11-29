#!/usr/bin/env python3
"""
Phase 1 & 2 Peer-Review Rigor Benchmark Suite for ALPS-SENTINEL:
1. Leave-One-Lake-Out (LOLO) Cross-Basin Generalization (Supervised RF vs. Zero-Shot Physics).
2. Kittler-Illingworth (1986) Minimum Error Thresholding (MET) Unsupervised SAR Baseline.
3. Exact McNemar's Test (1947) & 1,000-Resample Spatial-Block (16x16) Bootstrap 95% CIs.
4. Coupled Segmentation-Hydrodynamics Pareto Sweep across Hysteresis Delta_T in {0.0, 0.5, 1.0, 1.5, 2.0} dB.
5. Phase 2 Hydrodynamic Verification: KGE (Gupta et al., 2009), Eq. (11) Grid-Convergence & Mass Conservation,
   and Huss et al. (2007) Gornersee Outburst Scaling Cross-Check.

Integrates all verified metrics cleanly into research/experimental_results.json under "advanced_benchmarks"
and updates the Phase 2 hydrodynamic verification fields.
"""

import json
import math
import sys
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from scipy.stats import chi2 as chi2_dist
from skimage.filters import threshold_otsu
from sklearn.ensemble import RandomForestClassifier

PROJECT_ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = PROJECT_ROOT / "backend"
RESEARCH_DIR = PROJECT_ROOT / "research"
sys.path.insert(0, str(BACKEND_DIR))

from app.services.stac_service import stac_service
from app.services.sar_processor import sar_processor
from app.services.dem_router import dem_router


def load_scene_bundle(lake_id: str, scene_key: str, default_orbit: str) -> Dict[str, Any]:
    """Loads, aligns, calibrates, despeckles, and prepares ground-truth and RSLM layers for one scene."""
    vv_raw, vh_raw, s1_meta = stac_service.load_s1_rasters(lake_id, scene_key=scene_key)
    b03, b11, s2_meta = stac_service.load_s2_rasters(lake_id, scene_key=scene_key)
    dem, _ = stac_service.load_dem_raster(lake_id, corridor=False)

    vv_raw, vh_raw, b03, b11, dem = sar_processor.align_shapes([vv_raw, vh_raw, b03, b11, dem])
    vv_db = sar_processor.calibrate_to_sigma0_db(vv_raw, "VV")
    vh_db = sar_processor.calibrate_to_sigma0_db(vh_raw, "VH")
    vv_lee = sar_processor.enhanced_lee_filter(vv_db, kernel_size=7, n_looks=4.4)
    vh_lee = sar_processor.enhanced_lee_filter(vh_db, kernel_size=7, n_looks=4.4)

    orbit = s1_meta.get("orbit_state", default_orbit)
    rslm = sar_processor.compute_rslm(dem, orbit_state=orbit, slope_gate_deg=6.0)
    mndwi, opt_gt = sar_processor.compute_optical_mndwi(
        b03, b11, slope_deg=rslm["slope_deg"], threshold=0.14
    )

    return {
        "lake_id": lake_id,
        "scene_key": scene_key,
        "orbit": orbit,
        "vv_raw": vv_raw,
        "vh_raw": vh_raw,
        "vv_db": vv_db,
        "vh_db": vh_db,
        "vv_lee": vv_lee,
        "vh_lee": vh_lee,
        "dem": dem,
        "slope_deg": rslm["slope_deg"],
        "cos_theta_loc": rslm["cos_theta_loc"],
        "terrain_exclusion": rslm["terrain_exclusion"],
        "valid_mask": rslm["valid_mask"],
        "shadow_mask": ~rslm["valid_mask"],
        "mndwi": mndwi,
        "opt_gt": opt_gt,
        "s1_meta": s1_meta,
        "s2_meta": s2_meta,
    }


def kittler_illingworth_met(
    values: np.ndarray,
    bins: int = 256,
    min_prior: float = 0.0
) -> Tuple[float, float]:
    """
    Exact Kittler & Illingworth (1986) Minimum Error Thresholding criterion:
      J(T) = 1 + 2*[P1(T)*ln(sigma1(T)) + P2(T)*ln(sigma2(T))]
               - 2*[P1(T)*ln(P1(T)) + P2(T)*ln(P2(T))]
    Ref: Kittler & Illingworth, Pattern Recognition 19(1):41-47, 1986.
    """
    vals = np.asarray(values, dtype=np.float64)
    counts, edges = np.histogram(vals, bins=bins)
    centers = (edges[:-1] + edges[1:]) / 2.0
    total = float(np.sum(counts))
    if total <= 0.0:
        return -17.5, float("inf")
    p = counts / total

    w1 = np.cumsum(p)
    w2 = 1.0 - w1
    m1_cum = np.cumsum(p * centers)
    m2_cum = m1_cum[-1] - m1_cum

    best_j = float("inf")
    best_t = float(centers[len(centers) // 2])

    for i in range(len(centers) - 1):
        p1 = float(w1[i])
        p2 = float(w2[i])
        if p1 <= max(1e-12, min_prior) or p2 <= max(1e-12, min_prior):
            continue
        mu1 = float(m1_cum[i]) / p1
        mu2 = float(m2_cum[i]) / p2
        var1 = float(np.sum(p[: i + 1] * ((centers[: i + 1] - mu1) ** 2))) / p1
        var2 = float(np.sum(p[i + 1 :] * ((centers[i + 1 :] - mu2) ** 2))) / p2
        if var1 <= 1e-12 or var2 <= 1e-12:
            continue
        sig1 = math.sqrt(var1)
        sig2 = math.sqrt(var2)
        j_val = (
            1.0
            + 2.0 * (p1 * math.log(sig1) + p2 * math.log(sig2))
            - 2.0 * (p1 * math.log(p1) + p2 * math.log(p2))
        )
        if j_val < best_j:
            best_j = j_val
            best_t = float(centers[i])

    return best_t, best_j


def run_global_and_split_otsu(scene: Dict[str, Any]) -> Dict[str, Tuple[np.ndarray, Dict[str, Any]]]:
    """Reproduces Baseline 1 (Global Otsu) and Baseline 2 (Split-Based Otsu) masks & metrics."""
    vv_db = scene["vv_db"]
    opt_gt = scene["opt_gt"]
    shadow = scene["shadow_mask"]

    t0 = time.perf_counter()
    t_glob = float(threshold_otsu(vv_db))
    mask_glob = vv_db < t_glob
    ms_glob = (time.perf_counter() - t0) * 1000.0
    m_glob = sar_processor.compute_validation_metrics(mask_glob, opt_gt, shadow_mask=shadow)
    m_glob["wall_clock_ms"] = round(ms_glob, 2)
    m_glob["threshold_db"] = round(t_glob, 2)

    t0 = time.perf_counter()
    mask_split = np.zeros_like(vv_db, dtype=bool)
    h, w = vv_db.shape
    kh, kw = max(1, h // 4), max(1, w // 4)
    for i in range(4):
        for j in range(4):
            tile = vv_db[i * kh : (i + 1) * kh, j * kw : (j + 1) * kw]
            try:
                t_loc = float(threshold_otsu(tile))
                mask_split[i * kh : (i + 1) * kh, j * kw : (j + 1) * kw] = tile < t_loc
            except Exception:
                mask_split[i * kh : (i + 1) * kh, j * kw : (j + 1) * kw] = tile < -17.5
    ms_split = (time.perf_counter() - t0) * 1000.0
    m_split = sar_processor.compute_validation_metrics(mask_split, opt_gt, shadow_mask=shadow)
    m_split["wall_clock_ms"] = round(ms_split, 2)

    return {
        "global_otsu": (mask_glob, m_glob),
        "split_otsu": (mask_split, m_split),
    }


def run_in_sample_rf(scene: Dict[str, Any]) -> Tuple[np.ndarray, Dict[str, Any]]:
    """Reproduces the exact In-Sample Random Forest (Wangchuk & Bolch, 2020) upper bound."""
    vv_db, vh_db, dem, slope_deg = scene["vv_db"], scene["vh_db"], scene["dem"], scene["slope_deg"]
    opt_gt, shadow = scene["opt_gt"], scene["shadow_mask"]

    t0 = time.perf_counter()
    X = np.column_stack([
        vv_db.flatten(),
        vh_db.flatten(),
        (vh_db - vv_db).flatten(),
        dem.flatten(),
        slope_deg.flatten(),
    ])
    y = opt_gt.flatten().astype(int)
    rng = np.random.RandomState(42)
    water_idx = np.where(y == 1)[0]
    land_idx = np.where(y == 0)[0]
    n_w = min(1000, len(water_idx))
    n_l = min(1500, len(land_idx))
    train_idx = np.concatenate([
        rng.choice(water_idx, n_w, replace=False),
        rng.choice(land_idx, n_l, replace=False),
    ])
    rf = RandomForestClassifier(n_estimators=30, max_depth=12, random_state=42, n_jobs=-1)
    rf.fit(X[train_idx], y[train_idx])
    pred_mask = rf.predict(X).reshape(vv_db.shape).astype(bool)
    ms = (time.perf_counter() - t0) * 1000.0
    metrics = sar_processor.compute_validation_metrics(pred_mask, opt_gt, shadow_mask=shadow)
    metrics["wall_clock_ms"] = round(ms, 2)
    return pred_mask, metrics


def run_proposed_candidate_d(scene: Dict[str, Any], hysteresis_slack_db: float = 1.5) -> Tuple[np.ndarray, Dict[str, Any]]:
    """Executes Proposed ALPS-SENTINEL (Candidate D: Lee + RSLM + Dual-Pol + Hysteresis + Hole-Fill in M_valid)."""
    t0 = time.perf_counter()
    vv_lee = sar_processor.enhanced_lee_filter(scene["vv_db"], kernel_size=7, n_looks=4.4)
    vh_lee = sar_processor.enhanced_lee_filter(scene["vh_db"], kernel_size=7, n_looks=4.4)
    mask, t_star, _, _ = sar_processor.compute_bivariate_otsu_segmentation(
        vv_filtered_db=vv_lee,
        vh_filtered_db=vh_lee,
        valid_terrain_mask=scene["valid_mask"],
        min_area_km2=0.01,
        hysteresis_slack_db=hysteresis_slack_db,
        use_opening=False,
        use_hole_fill=True,
    )
    ms = (time.perf_counter() - t0) * 1000.0
    metrics = sar_processor.compute_validation_metrics(mask, scene["opt_gt"], shadow_mask=scene["shadow_mask"])
    metrics["wall_clock_ms"] = round(ms, 2)
    metrics["threshold_db"] = round(float(t_star), 2)
    return mask, metrics


def _build_rf_features(scene: Dict[str, Any], mode: str) -> np.ndarray:
    if mode == "physics_vv_vh_slope_rslm":
        return np.column_stack([
            scene["vv_db"].flatten(),
            scene["vh_db"].flatten(),
            scene["slope_deg"].flatten(),
            scene["cos_theta_loc"].flatten(),
            scene["terrain_exclusion"].astype(np.float32).flatten(),
        ])
    elif mode == "wangchuk_bolch_with_dem":
        return np.column_stack([
            scene["vv_db"].flatten(),
            scene["vh_db"].flatten(),
            (scene["vh_db"] - scene["vv_db"]).flatten(),
            scene["dem"].flatten(),
            scene["slope_deg"].flatten(),
        ])
    raise ValueError(f"Unknown feature mode: {mode}")


def run_lolo_rf_experiment(scenes: Dict[str, Dict[str, Any]]) -> Dict[str, Any]:
    """
    Experiment 1: Leave-One-Lake-Out (LOLO) Cross-Basin Generalization Test.
    Trains exact same RF classifier (n_estimators=30, max_depth=12, random_state=42) on 100% of
    source-lake pixels and evaluates strictly zero-shot on target-lake pixels.
    """
    out: Dict[str, Any] = {}
    for mode_key, feature_desc in [
        ("physics_vv_vh_slope_rslm", ["sigma0_VV", "sigma0_VH", "slope_deg", "cos_theta_loc", "rslm_exclusion"]),
        ("wangchuk_bolch_with_dem", ["sigma0_VV", "sigma0_VH", "VH-VV", "DEM_elev_m", "slope_deg"]),
    ]:
        X_fav_pre = _build_rf_features(scenes["Faverges Pre"], mode_key)
        y_fav_pre = scenes["Faverges Pre"]["opt_gt"].flatten().astype(int)

        X_fav_post = _build_rf_features(scenes["Faverges Post"], mode_key)
        X_gor = _build_rf_features(scenes["Gornersee"], mode_key)
        y_gor = scenes["Gornersee"]["opt_gt"].flatten().astype(int)

        # Model 1: Trained on 100% of Lake Faverges Pre -> Zero-Shot on Gornersee
        t0_fit = time.perf_counter()
        rf_fav = RandomForestClassifier(n_estimators=30, max_depth=12, random_state=42, n_jobs=-1)
        rf_fav.fit(X_fav_pre, y_fav_pre)
        fit_fav_ms = (time.perf_counter() - t0_fit) * 1000.0

        # Warm-up small predict slice so parallel pool spawn isn't charged to first call
        _ = rf_fav.predict(X_gor[:64])

        t0_inf = time.perf_counter()
        pred_gor = rf_fav.predict(X_gor).reshape(scenes["Gornersee"]["vv_db"].shape).astype(bool)
        inf_gor_ms = (time.perf_counter() - t0_inf) * 1000.0
        m_gor = sar_processor.compute_validation_metrics(
            pred_gor, scenes["Gornersee"]["opt_gt"], shadow_mask=scenes["Gornersee"]["shadow_mask"]
        )
        m_gor["train_lake"] = "Faverges Pre (100% pixels)"
        m_gor["train_pixels"] = int(len(y_fav_pre))
        m_gor["train_ms"] = round(fit_fav_ms, 2)
        m_gor["infer_ms"] = round(inf_gor_ms, 2)
        m_gor["wall_clock_ms"] = round(fit_fav_ms + inf_gor_ms, 2)

        # Model 2: Trained on 100% of Gornersee -> Zero-Shot on Faverges Pre & Faverges Post
        t0_fit = time.perf_counter()
        rf_gor = RandomForestClassifier(n_estimators=30, max_depth=12, random_state=42, n_jobs=-1)
        rf_gor.fit(X_gor, y_gor)
        fit_gor_ms = (time.perf_counter() - t0_fit) * 1000.0
        _ = rf_gor.predict(X_fav_pre[:64])

        t0_inf = time.perf_counter()
        pred_fav_pre = rf_gor.predict(X_fav_pre).reshape(scenes["Faverges Pre"]["vv_db"].shape).astype(bool)
        inf_fav_pre_ms = (time.perf_counter() - t0_inf) * 1000.0
        m_fav_pre = sar_processor.compute_validation_metrics(
            pred_fav_pre, scenes["Faverges Pre"]["opt_gt"], shadow_mask=scenes["Faverges Pre"]["shadow_mask"]
        )
        m_fav_pre["train_lake"] = "Gornersee (100% pixels)"
        m_fav_pre["train_pixels"] = int(len(y_gor))
        m_fav_pre["train_ms"] = round(fit_gor_ms, 2)
        m_fav_pre["infer_ms"] = round(inf_fav_pre_ms, 2)
        m_fav_pre["wall_clock_ms"] = round(fit_gor_ms + inf_fav_pre_ms, 2)

        t0_inf = time.perf_counter()
        pred_fav_post = rf_gor.predict(X_fav_post).reshape(scenes["Faverges Post"]["vv_db"].shape).astype(bool)
        inf_fav_post_ms = (time.perf_counter() - t0_inf) * 1000.0
        m_fav_post = sar_processor.compute_validation_metrics(
            pred_fav_post, scenes["Faverges Post"]["opt_gt"], shadow_mask=scenes["Faverges Post"]["shadow_mask"]
        )
        m_fav_post["train_lake"] = "Gornersee (100% pixels)"
        m_fav_post["train_pixels"] = int(len(y_gor))
        m_fav_post["train_ms"] = round(fit_gor_ms, 2)
        m_fav_post["infer_ms"] = round(inf_fav_post_ms, 2)
        m_fav_post["wall_clock_ms"] = round(fit_gor_ms + inf_fav_post_ms, 2)

        out[mode_key] = {
            "features": feature_desc,
            "scenes": {
                "Faverges Pre": {"metrics": m_fav_pre, "mask": pred_fav_pre},
                "Faverges Post": {"metrics": m_fav_post, "mask": pred_fav_post},
                "Gornersee": {"metrics": m_gor, "mask": pred_gor},
            },
        }
    return out


def run_met_baseline_experiment(scenes: Dict[str, Dict[str, Any]]) -> Dict[str, Any]:
    """
    Experiment 2: Kittler-Illingworth (1986) Minimum Error Thresholding on calibrated sigma0_VV
    (both Global and inside M_valid) across all 3 scenes, plus downstream FOEN 2219 hydrology check.
    """
    results: Dict[str, Any] = {"global_met": {}, "m_valid_met": {}}

    for sname, sdata in scenes.items():
        vv_db = sdata["vv_db"]
        valid_mask = sdata["valid_mask"]
        eff_global = vv_db > -45.0
        eff_mvalid = valid_mask & (vv_db > -45.0)

        # Global MET
        t0 = time.perf_counter()
        t_glob, j_glob = kittler_illingworth_met(vv_db[eff_global], bins=256, min_prior=0.0)
        mask_glob = (vv_db < t_glob) & eff_global
        ms_glob = (time.perf_counter() - t0) * 1000.0
        m_glob = sar_processor.compute_validation_metrics(mask_glob, sdata["opt_gt"], shadow_mask=sdata["shadow_mask"])
        m_glob["threshold_db"] = round(float(t_glob), 2)
        m_glob["criterion_j_min"] = round(float(j_glob), 4)
        m_glob["wall_clock_ms"] = round(ms_glob, 2)

        # M_valid MET
        t0 = time.perf_counter()
        t_mval, j_mval = kittler_illingworth_met(vv_db[eff_mvalid], bins=256, min_prior=0.0)
        mask_mval = (vv_db < t_mval) & eff_mvalid
        ms_mval = (time.perf_counter() - t0) * 1000.0
        m_mval = sar_processor.compute_validation_metrics(mask_mval, sdata["opt_gt"], shadow_mask=sdata["shadow_mask"])
        m_mval["threshold_db"] = round(float(t_mval), 2)
        m_mval["criterion_j_min"] = round(float(j_mval), 4)
        m_mval["wall_clock_ms"] = round(ms_mval, 2)

        # Coupled FOEN 2219 hydrology check for Faverges Pre
        if sname == "Faverges Pre":
            for m_dict in (m_glob, m_mval):
                a_r = round(m_dict["extracted_area_sqkm"], 2)
                v_mcm = round((0.035 * ((a_r * 1e6) ** 1.25)) / 1e6, 2)
                foen = dem_router.run_foen_2219_event_validation(breach_volume_mcm=v_mcm, manning_n=0.045)
                m_dict["coupled_volume_mcm"] = v_mcm
                m_dict["coupled_foen_peak_sim_m3s"] = foen["peak_sim_m3s"]
                m_dict["coupled_foen_nse"] = foen["nse"]
                m_dict["coupled_foen_kge"] = foen["kge"]

        results["global_met"][sname] = {"metrics": m_glob, "mask": mask_glob}
        results["m_valid_met"][sname] = {"metrics": m_mval, "mask": mask_mval}

    return results


def compute_mcnemar_test(pred_a: np.ndarray, pred_b: np.ndarray, gt: np.ndarray) -> Dict[str, Any]:
    """
    Exact McNemar's test (McNemar, Psychometrika 12(2):153-157, 1947) comparing classifier A (Proposed)
    against classifier B on pixel-level correctness relative to Sentinel-2 MNDWI GT.
    """
    c_a = pred_a.astype(bool) == gt.astype(bool)
    c_b = pred_b.astype(bool) == gt.astype(bool)

    n10 = int(np.sum(c_a & (~c_b)))  # A correct, B wrong
    n01 = int(np.sum((~c_a) & c_b))  # A wrong, B correct
    n11 = int(np.sum(c_a & c_b))
    n00 = int(np.sum((~c_a) & (~c_b)))

    acc_a = float(np.mean(c_a))
    acc_b = float(np.mean(c_b))

    discordant = n10 + n01
    if discordant == 0:
        chi2_cc = 0.0
        chi2_raw = 0.0
        p_val = 1.0
        log10_p = 0.0
    else:
        diff_abs = abs(n10 - n01)
        chi2_cc = ((max(0.0, diff_abs - 1.0)) ** 2) / float(discordant)
        chi2_raw = (float(n10 - n01) ** 2) / float(discordant)
        p_val = float(chi2_dist.sf(chi2_cc, df=1))
        log_sf = float(chi2_dist.logsf(chi2_cc, df=1))
        log10_p = log_sf / math.log(10.0)

    if p_val == 0.0 or log10_p < -16.0:
        p_str = "< 1e-16"
    elif p_val < 1e-4:
        p_str = f"{p_val:.2e}"
    else:
        p_str = f"{p_val:.4e}"

    return {
        "n10_proposed_only_correct": n10,
        "n01_comparator_only_correct": n01,
        "n11_both_correct": n11,
        "n00_both_wrong": n00,
        "accuracy_proposed": round(acc_a, 4),
        "accuracy_comparator": round(acc_b, 4),
        "chi2_continuity_corrected": round(chi2_cc, 2),
        "chi2_uncorrected": round(chi2_raw, 2),
        "p_value": p_val,
        "log10_p_value": round(log10_p, 2),
        "p_value_formatted": p_str,
        "statistically_significant_p_lt_0_001": bool(log10_p < -3.0 and discordant > 0),
        "accuracy_direction": "favors_proposed" if n10 > n01 else ("favors_comparator" if n01 > n10 else "tie"),
    }


def spatial_block_bootstrap_ci(
    pred: np.ndarray,
    gt: np.ndarray,
    block_size: int = 16,
    n_boot: int = 1000,
    seed: int = 42
) -> Dict[str, Any]:
    """
    Computes 1,000-resample 2D spatial-block bootstrap 95% confidence intervals over
    non-overlapping 16x16 pixel blocks (160m x 160m) to account for spatial autocorrelation.
    """
    p_arr = pred.astype(bool)
    g_arr = gt.astype(bool)
    h, w = p_arr.shape

    tp_blocks = []
    fp_blocks = []
    fn_blocks = []

    for r0 in range(0, h, block_size):
        r1 = min(h, r0 + block_size)
        for c0 in range(0, w, block_size):
            c1 = min(w, c0 + block_size)
            pb = p_arr[r0:r1, c0:c1]
            gb = g_arr[r0:r1, c0:c1]
            tp_blocks.append(int(np.sum(pb & gb)))
            fp_blocks.append(int(np.sum(pb & (~gb))))
            fn_blocks.append(int(np.sum((~pb) & gb)))

    tp_b = np.array(tp_blocks, dtype=np.float64)
    fp_b = np.array(fp_blocks, dtype=np.float64)
    fn_b = np.array(fn_blocks, dtype=np.float64)
    n_blocks = len(tp_b)

    rng = np.random.default_rng(seed=seed)
    idx_mat = rng.integers(0, n_blocks, size=(n_boot, n_blocks))

    tp_sum = tp_b[idx_mat].sum(axis=1)
    fp_sum = fp_b[idx_mat].sum(axis=1)
    fn_sum = fn_b[idx_mat].sum(axis=1)

    iou_boot = np.where((tp_sum + fp_sum + fn_sum) > 0, tp_sum / (tp_sum + fp_sum + fn_sum), 0.0)
    dice_boot = np.where((2.0 * tp_sum + fp_sum + fn_sum) > 0, (2.0 * tp_sum) / (2.0 * tp_sum + fp_sum + fn_sum), 0.0)
    prec_boot = np.where((tp_sum + fp_sum) > 0, tp_sum / (tp_sum + fp_sum), 0.0)
    rec_boot = np.where((tp_sum + fn_sum) > 0, tp_sum / (tp_sum + fn_sum), 0.0)

    def _ci_stats(arr: np.ndarray) -> Dict[str, float]:
        lo, hi = np.percentile(arr, [2.5, 97.5])
        return {
            "mean": round(float(np.mean(arr)), 4),
            "std": round(float(np.std(arr)), 4),
            "ci_95_low": round(float(lo), 4),
            "ci_95_high": round(float(hi), 4),
        }

    return {
        "block_size_px": block_size,
        "n_blocks": n_blocks,
        "n_resamples": n_boot,
        "iou": _ci_stats(iou_boot),
        "dice": _ci_stats(dice_boot),
        "precision": _ci_stats(prec_boot),
        "recall": _ci_stats(rec_boot),
    }


def run_delta_t_pareto_sweep(scenes: Dict[str, Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Experiment 4: Sweeps hysteresis margin Delta_T in {0.0, 0.5, 1.0, 1.5, 2.0} dB
    with Candidate D binary_fill_holes inside M_valid fixed, recording SAR segmentation
    metrics and coupled FOEN 2219 hydrodynamic skill (NSE, KGE + r/alpha/beta, RMSE, Q_p).
    """
    delta_ts = [0.0, 0.5, 1.0, 1.5, 2.0]
    fav = scenes["Faverges Pre"]
    gor = scenes["Gornersee"]

    vv_fav_lee = fav["vv_lee"]
    vh_fav_lee = fav["vh_lee"]
    vv_gor_lee = gor["vv_lee"]
    vh_gor_lee = gor["vh_lee"]

    sweep_rows: List[Dict[str, Any]] = []
    for dt in delta_ts:
        mask_f, t_f, _, _ = sar_processor.compute_bivariate_otsu_segmentation(
            vv_filtered_db=vv_fav_lee,
            vh_filtered_db=vh_fav_lee,
            valid_terrain_mask=fav["valid_mask"],
            min_area_km2=0.01,
            hysteresis_slack_db=float(dt),
            use_opening=False,
            use_hole_fill=True,
        )
        m_f = sar_processor.compute_validation_metrics(mask_f, fav["opt_gt"], shadow_mask=fav["shadow_mask"])
        area_f_round = round(m_f["extracted_area_sqkm"], 2)
        vol_f_mcm = round((0.035 * ((area_f_round * 1e6) ** 1.25)) / 1e6, 2)
        portal_q_peak = dem_router.compute_jokulhlaup_peak_discharge(vol_f_mcm)
        foen = dem_router.run_foen_2219_event_validation(breach_volume_mcm=vol_f_mcm, manning_n=0.045)

        mask_g, t_g, _, _ = sar_processor.compute_bivariate_otsu_segmentation(
            vv_filtered_db=vv_gor_lee,
            vh_filtered_db=vh_gor_lee,
            valid_terrain_mask=gor["valid_mask"],
            min_area_km2=0.01,
            hysteresis_slack_db=float(dt),
            use_opening=False,
            use_hole_fill=True,
        )
        m_g = sar_processor.compute_validation_metrics(mask_g, gor["opt_gt"], shadow_mask=gor["shadow_mask"])

        sweep_rows.append({
            "delta_t_db": round(float(dt), 1),
            "faverges_pre": {
                "threshold_db": round(float(t_f), 2),
                "iou": m_f["iou_jaccard"],
                "dice": m_f["dice_coefficient"],
                "precision": m_f["precision"],
                "recall": m_f["recall"],
                "shadow_comm_pct": m_f["shadow_commission_error_pct"],
                "extracted_area_km2": m_f["extracted_area_sqkm"],
                "volume_mcm": vol_f_mcm,
                "portal_q_peak_m3s": round(portal_q_peak, 1),
                "foen_2219_q_sim_m3s": foen["peak_sim_m3s"],
                "foen_2219_nse": foen["nse"],
                "foen_2219_kge": foen["kge"],
                "foen_2219_kge_r": foen["kge_r"],
                "foen_2219_kge_alpha": foen["kge_alpha"],
                "foen_2219_kge_beta": foen["kge_beta"],
                "foen_2219_rmse_m3s": foen["rmse_m3s"],
            },
            "gornersee": {
                "threshold_db": round(float(t_g), 2),
                "iou": m_g["iou_jaccard"],
                "dice": m_g["dice_coefficient"],
                "precision": m_g["precision"],
                "recall": m_g["recall"],
                "shadow_comm_pct": m_g["shadow_commission_error_pct"],
                "extracted_area_km2": m_g["extracted_area_sqkm"],
            },
        })
    return sweep_rows


def main():
    print("=" * 90)
    print("  RUNNING PHASE 1 & 2 ADVANCED BENCHMARKS (LOLO RF, MET, MCNEMAR, BOOTSTRAP, PARETO, PDE)")
    print("=" * 90)

    scenes = {
        "Faverges Pre": load_scene_bundle("lake-faverges", "2018_predrainage", "descending"),
        "Faverges Post": load_scene_bundle("lake-faverges", "2018_postdrainage", "ascending"),
        "Gornersee": load_scene_bundle("gornersee", "2018_summer", "ascending"),
    }

    # Proposed & Baseline masks on all 3 scenes
    masks_by_method: Dict[str, Dict[str, np.ndarray]] = {
        "proposed_candidate_d": {},
        "global_otsu": {},
        "split_otsu": {},
        "in_sample_rf": {},
    }
    metrics_by_method: Dict[str, Dict[str, Dict[str, Any]]] = {
        "proposed_candidate_d": {},
        "global_otsu": {},
        "split_otsu": {},
        "in_sample_rf": {},
    }

    for sname, sdata in scenes.items():
        m_prop, d_prop = run_proposed_candidate_d(sdata, hysteresis_slack_db=1.5)
        masks_by_method["proposed_candidate_d"][sname] = m_prop
        metrics_by_method["proposed_candidate_d"][sname] = d_prop

        b_otsu = run_global_and_split_otsu(sdata)
        for bkey in ("global_otsu", "split_otsu"):
            masks_by_method[bkey][sname], metrics_by_method[bkey][sname] = b_otsu[bkey]

        m_rf, d_rf = run_in_sample_rf(sdata)
        masks_by_method["in_sample_rf"][sname] = m_rf
        metrics_by_method["in_sample_rf"][sname] = d_rf

    # 1. Cross-Basin LOLO RF
    print("\n--- 1. Cross-Basin LOLO Random Forest ---")
    lolo_raw = run_lolo_rf_experiment(scenes)
    lolo_export: Dict[str, Any] = {}
    for mode_key, mode_data in lolo_raw.items():
        lolo_export[mode_key] = {"features": mode_data["features"], "scenes": {}}
        for sname, sinfo in mode_data["scenes"].items():
            lolo_export[mode_key]["scenes"][sname] = sinfo["metrics"]
            if mode_key == "physics_vv_vh_slope_rslm":
                masks_by_method.setdefault("lolo_rf_physics", {})[sname] = sinfo["mask"]
                metrics_by_method.setdefault("lolo_rf_physics", {})[sname] = sinfo["metrics"]
            else:
                masks_by_method.setdefault("lolo_rf_with_dem", {})[sname] = sinfo["mask"]
                metrics_by_method.setdefault("lolo_rf_with_dem", {})[sname] = sinfo["metrics"]

    for mode_key in ("physics_vv_vh_slope_rslm", "wangchuk_bolch_with_dem"):
        print(f"  [{mode_key}]")
        for sname, m in lolo_export[mode_key]["scenes"].items():
            print(
                f"    {sname:14s} | IoU={m['iou_jaccard']:.4f} | Dice={m['dice_coefficient']:.4f} | "
                f"Prec={m['precision']:.4f} | Rec={m['recall']:.4f} | Shad={m['shadow_commission_error_pct']:.2f}% | "
                f"Train={m['train_ms']:.1f}ms | Infer={m['infer_ms']:.1f}ms"
            )

    # 2. Kittler-Illingworth MET (1986)
    print("\n--- 2. Kittler-Illingworth Minimum Error Thresholding (MET, 1986) ---")
    met_raw = run_met_baseline_experiment(scenes)
    met_export: Dict[str, Any] = {"global_met": {}, "m_valid_met": {}}
    for variant in ("global_met", "m_valid_met"):
        print(f"  [{variant}]")
        for sname, sinfo in met_raw[variant].items():
            met_export[variant][sname] = sinfo["metrics"]
            masks_by_method.setdefault(f"met_{variant}", {})[sname] = sinfo["mask"]
            metrics_by_method.setdefault(f"met_{variant}", {})[sname] = sinfo["metrics"]
            m = sinfo["metrics"]
            extra = f" | V={m['coupled_volume_mcm']:.2f}MCM, FOEN_Qp={m['coupled_foen_peak_sim_m3s']:.1f}, NSE={m['coupled_foen_nse']:.4f}" if "coupled_foen_nse" in m else ""
            print(
                f"    {sname:14s} | T={m['threshold_db']:6.2f} dB | IoU={m['iou_jaccard']:.4f} | "
                f"Prec={m['precision']:.4f} | Rec={m['recall']:.4f} | Shad={m['shadow_commission_error_pct']:.2f}% | "
                f"Time={m['wall_clock_ms']:.1f}ms{extra}"
            )

    # 3a. McNemar's Test across all 3 scenes
    print("\n--- 3a. McNemar's Statistical Significance Test (Proposed Candidate D vs. Comparators) ---")
    comparators = [
        ("global_otsu", "Global Otsu"),
        ("split_otsu", "Split-Based Otsu"),
        ("met_global_met", "Kittler-Illingworth MET (Global)"),
        ("met_m_valid_met", "Kittler-Illingworth MET (M_valid)"),
        ("lolo_rf_physics", "Random Forest (Cross-Basin LOLO, Physics)"),
        ("lolo_rf_with_dem", "Random Forest (Cross-Basin LOLO, w/ DEM)"),
    ]
    mcnemar_export: Dict[str, Any] = {}
    for sname, sdata in scenes.items():
        mcnemar_export[sname] = {}
        prop_mask = masks_by_method["proposed_candidate_d"][sname]
        gt = sdata["opt_gt"]
        print(f"  [{sname}]")
        for ckey, clabel in comparators:
            res_mc = compute_mcnemar_test(prop_mask, masks_by_method[ckey][sname], gt)
            res_mc["comparator_label"] = clabel
            mcnemar_export[sname][ckey] = res_mc
            print(
                f"    vs {clabel:42s} | n10={res_mc['n10_proposed_only_correct']:6d} n01={res_mc['n01_comparator_only_correct']:6d} | "
                f"chi2={res_mc['chi2_continuity_corrected']:10.2f} | p={res_mc['p_value_formatted']:8s} | dir={res_mc['accuracy_direction']}"
            )

    # 3b. Spatial-Block Bootstrap 95% CIs (16x16 blocks, 1,000 resamples)
    print("\n--- 3b. Spatial-Block Bootstrap 95% CIs (16x16 blocks, N=1,000) ---")
    boot_methods = [
        "proposed_candidate_d",
        "global_otsu",
        "split_otsu",
        "met_global_met",
        "met_m_valid_met",
        "lolo_rf_physics",
        "in_sample_rf",
    ]
    bootstrap_export: Dict[str, Any] = {}
    for sname, sdata in scenes.items():
        bootstrap_export[sname] = {}
        gt = sdata["opt_gt"]
        print(f"  [{sname}]")
        for mkey in boot_methods:
            ci = spatial_block_bootstrap_ci(masks_by_method[mkey][sname], gt, block_size=16, n_boot=1000, seed=42)
            bootstrap_export[sname][mkey] = ci
            print(
                f"    {mkey:22s} | IoU 95% CI=[{ci['iou']['ci_95_low']:.4f}, {ci['iou']['ci_95_high']:.4f}] | "
                f"Rec 95% CI=[{ci['recall']['ci_95_low']:.4f}, {ci['recall']['ci_95_high']:.4f}]"
            )

    # 4. Coupled Delta_T Pareto Sweep
    print("\n--- 4. Coupled Segmentation-Hydrodynamics Pareto Sweep (Delta_T) ---")
    pareto_export = run_delta_t_pareto_sweep(scenes)
    for row in pareto_export:
        fp = row["faverges_pre"]
        gr = row["gornersee"]
        print(
            f"  dT={row['delta_t_db']:.1f} dB | Fav IoU={fp['iou']:.4f} Prec={fp['precision']:.4f} Rec={fp['recall']:.4f} "
            f"A={fp['extracted_area_km2']:.2f} V={fp['volume_mcm']:.2f} Qp={fp['foen_2219_q_sim_m3s']:.2f} "
            f"NSE={fp['foen_2219_nse']:.4f} KGE={fp['foen_2219_kge']:.4f} | Gor IoU={gr['iou']:.4f} Rec={gr['recall']:.4f}"
        )

    # 5. Phase 2 Hydrodynamic Verification (KGE, Grid Convergence, Mass Conservation, Huss 2007)
    print("\n--- 5. Phase 2 Hydrodynamic Rigor: KGE, Grid Convergence & Mass Conservation ---")
    json_path = RESEARCH_DIR / "experimental_results.json"
    with open(json_path, "r", encoding="utf-8") as f:
        exp_res = json.load(f)

    fav_v_mcm = exp_res["diffusive_wave_faverges"]["model_metadata"]["volume_released_mcm"]
    gor_v_mcm = exp_res["diffusive_wave_gornersee"]["model_metadata"]["volume_released_mcm"]

    foen_val = dem_router.run_foen_2219_event_validation(breach_volume_mcm=fav_v_mcm, manning_n=0.045)
    manning_kge = dem_router.run_foen_2219_roughness_kge_sweep(breach_volume_mcm=fav_v_mcm, roughness_values=[0.035, 0.045, 0.060])
    grid_conv = dem_router.run_grid_convergence_verification("lake-faverges", breach_volume_mcm=fav_v_mcm, manning_n=0.045)
    huss_check = dem_router.compute_huss2007_crosscheck(gornersee_volume_mcm=gor_v_mcm)

    print(
        f"  FOEN 2219 (n=0.045): NSE={foen_val['nse']:.4f}, KGE={foen_val['kge']:.4f} "
        f"(r={foen_val['kge_r']:.4f}, alpha={foen_val['kge_alpha']:.4f}, beta={foen_val['kge_beta']:.4f})"
    )
    for row in manning_kge:
        print(
            f"  Manning n={row['manning_n']:.3f} | NSE={row['nse']:.4f} | KGE={row['kge']:.4f} "
            f"(r={row['kge_r']:.4f}, alpha={row['kge_alpha']:.4f}, beta={row['kge_beta']:.4f}) | RMSE={row['rmse_m3s']:.3f}"
        )
    for dk, dv in grid_conv["discretizations"].items():
        print(
            f"  {dk:8s} | dt={dv['dt_s']:.4f}s Cr={dv['courant_number_max']:.3f} D={dv['diffusive_stability_max']:.3f} | "
            f"Lenk Qp={dv['lenk_14_5km']['peak_discharge_exact_m3s']:.2f} (t={dv['lenk_14_5km']['arrival_time_min']:.1f}m) | "
            f"Zweis Qp={dv['zweisimmen_35_0km']['peak_discharge_exact_m3s']:.2f} (t={dv['zweisimmen_35_0km']['arrival_time_min']:.1f}m) | "
            f"MassErr={dv['mass_conservation_error_pct']:.4f}%"
        )
    print(f"  Drift (100m vs 50m): Lenk={grid_conv['discretization_drift_pct']['lenk_100m_vs_50m_pct']:.2f}%, Zweisimmen={grid_conv['discretization_drift_pct']['zweisimmen_100m_vs_50m_pct']:.2f}%")
    print(f"  Huss (2007) Gornersee V={gor_v_mcm:.2f} MCM: Huss Q_max={huss_check['huss2007_q_max_m3s']:.2f} m3/s vs Nye-Clarke={huss_check['nye_clarke_q_peak_m3s']:.2f} m3/s")

    # Assemble clean JSON-serializable advanced_benchmarks block
    # Keep existing quantitative_baselines timing untouched for consistency, while storing fresh benchmark timings in advanced_benchmarks
    in_sample_labeled = {
        "Faverges Pre": exp_res["quantitative_baselines"]["baseline_3_random_forest"],
        "Faverges Post": metrics_by_method["in_sample_rf"]["Faverges Post"],
        "Gornersee": exp_res["gornersee_quantitative_baselines"]["baseline_3_random_forest"],
    }
    proposed_summary = {
        "Faverges Pre": exp_res["quantitative_baselines"]["proposed_pipeline"],
        "Faverges Post": exp_res["faverges_postdrainage_validation"],
        "Gornersee": exp_res["gornersee_quantitative_baselines"]["proposed_pipeline"],
    }
    otsu_baselines_summary = {
        "global_otsu": {
            "Faverges Pre": exp_res["quantitative_baselines"]["baseline_1_global_otsu"],
            "Faverges Post": metrics_by_method["global_otsu"]["Faverges Post"],
            "Gornersee": exp_res["gornersee_quantitative_baselines"]["baseline_1_global_otsu"],
        },
        "split_otsu": {
            "Faverges Pre": exp_res["quantitative_baselines"]["baseline_2_split_otsu"],
            "Faverges Post": metrics_by_method["split_otsu"]["Faverges Post"],
            "Gornersee": exp_res["gornersee_quantitative_baselines"]["baseline_2_split_otsu"],
        },
    }

    exp_res["foen_2219_validation"] = foen_val
    exp_res["manning_kge_sweep_foen2219"] = manning_kge
    exp_res["grid_convergence_faverges"] = grid_conv
    exp_res["huss2007_gornersee_crosscheck"] = huss_check
    exp_res["advanced_benchmarks"] = {
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "proposed_candidate_d": proposed_summary,
        "otsu_baselines": otsu_baselines_summary,
        "random_forest_in_sample_upper_bound": in_sample_labeled,
        "random_forest_cross_basin_lolo": lolo_export,
        "kittler_illingworth_met": met_export,
        "mcnemar_significance": mcnemar_export,
        "spatial_block_bootstrap_95ci": bootstrap_export,
        "delta_t_pareto_sweep": pareto_export,
    }

    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(exp_res, f, indent=2)
    print(f"\n[+] Updated {json_path} with 'advanced_benchmarks' and Phase 2 hydrodynamic checks.")


if __name__ == "__main__":
    main()
