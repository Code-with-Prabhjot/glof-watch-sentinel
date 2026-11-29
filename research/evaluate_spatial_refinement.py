#!/usr/bin/env python3
"""
Phase 1 Controlled Experiment: Generalizable Spatial & Contextual Refinement Evaluation
Tests Candidates A-D with ONE fixed hyperparameter set across:
  1. Lake Faverges Pre-Drainage (2018-07-26 S1A vs 2018-07-09 S2B)
  2. Lake Faverges Post-Drainage (2018-07-28 S1B vs 2018-07-29 S2B)
  3. Gornersee Synchronous Summer (2018-08-15 S1A vs 2018-08-15 S2B)

Zero per-lake tuning. Zero data leakage.
"""

import json
import sys
import time
from pathlib import Path
import numpy as np
from scipy.ndimage import (
    binary_closing,
    binary_fill_holes,
    binary_propagation,
    convolve,
    label,
    uniform_filter,
)

PROJECT_ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = PROJECT_ROOT / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from app.services.stac_service import stac_service
from app.services.sar_processor import sar_processor
from app.services.dem_router import dem_router


def _min_area_filter(mask: np.ndarray, min_area_km2: float = 0.01) -> np.ndarray:
    labeled_array, num_features = label(mask)
    min_pixels = int(min_area_km2 / 1e-4)
    out = np.zeros_like(mask, dtype=bool)
    for fid in range(1, num_features + 1):
        comp = labeled_array == fid
        if np.sum(comp) >= min_pixels:
            out[comp] = True
    return out


def _prepare_scene(lake_id: str, scene_key: str, default_orbit: str):
    vv_raw, vh_raw, s1_meta = stac_service.load_s1_rasters(lake_id, scene_key=scene_key)
    b03, b11, _ = stac_service.load_s2_rasters(lake_id, scene_key=scene_key)
    dem, _ = stac_service.load_dem_raster(lake_id, corridor=False)

    vv_raw, vh_raw, b03, b11, dem = sar_processor.align_shapes([vv_raw, vh_raw, b03, b11, dem])
    vv_db = sar_processor.calibrate_to_sigma0_db(vv_raw, "VV")
    vh_db = sar_processor.calibrate_to_sigma0_db(vh_raw, "VH")
    vv_lee = sar_processor.enhanced_lee_filter(vv_db, kernel_size=7, n_looks=4.4)
    vh_lee = sar_processor.enhanced_lee_filter(vh_db, kernel_size=7, n_looks=4.4)

    orbit = s1_meta.get("orbit_state", default_orbit)
    rslm = sar_processor.compute_rslm(dem, orbit_state=orbit, slope_gate_deg=6.0)
    _, opt_gt = sar_processor.compute_optical_mndwi(b03, b11, slope_deg=rslm["slope_deg"], threshold=0.14)

    effective_valid = rslm["valid_mask"] & (vv_lee > -45.0)
    gamma_vh_vv = vh_lee - vv_lee
    vh_valid = vh_lee > -45.0
    cross_pol_gate = np.where(vh_valid, (vh_lee < -25.0) | (gamma_vh_vv < -6.0), True)

    return {
        "vv_db": vv_db,
        "vv_lee": vv_lee,
        "vh_lee": vh_lee,
        "valid_mask": rslm["valid_mask"],
        "effective_valid": effective_valid,
        "shadow_mask": ~rslm["valid_mask"],
        "cross_pol_gate": cross_pol_gate,
        "opt_gt": opt_gt,
    }


def _otsu_threshold(vv_lee: np.ndarray, effective_valid: np.ndarray) -> float:
    valid_pixels = vv_lee[effective_valid]
    counts, edges = np.histogram(valid_pixels, bins=256)
    centers = (edges[:-1] + edges[1:]) / 2.0
    p = counts / len(valid_pixels)
    w0 = np.cumsum(p)
    w1 = 1.0 - w0
    mean_cum = np.cumsum(p * centers)
    mean_tot = mean_cum[-1]
    valid = (w0 > 0) & (w1 > 0)
    bc_var = np.zeros_like(w0)
    bc_var[valid] = (
        w0[valid] * w1[valid] * ((mean_cum[valid] / w0[valid] - (mean_tot - mean_cum[valid]) / w1[valid]) ** 2)
    )
    return float(centers[int(np.argmax(bc_var))])


def candidate_a_baseline(data: dict):
    """Candidate A: Hysteresis (+1.5 dB) + 3x3 closing + valid_mask."""
    t0 = time.perf_counter()
    vv_lee, eff_valid, cross_pol = data["vv_lee"], data["effective_valid"], data["cross_pol_gate"]
    t_star = _otsu_threshold(vv_lee, eff_valid)
    struct8 = np.ones((3, 3), dtype=bool)
    seed = (vv_lee < t_star) & eff_valid & cross_pol
    cand = (vv_lee < (t_star + 1.5)) & eff_valid & cross_pol
    grown = binary_propagation(seed, structure=struct8, mask=cand)
    closed = binary_closing(grown, structure=struct8) & eff_valid
    final_mask = _min_area_filter(closed, 0.01)
    return final_mask, t_star, (time.perf_counter() - t0) * 1000.0


def candidate_b_mrf_icm(data: dict, beta: float = 0.35, tau_db: float = 1.5, n_iter: int = 8):
    """
    Candidate B: Markov Random Field / ICM Spatial Regularization inside M_valid.
    Data term centered at T* + 1.5 dB with 8-neighbor Ising smoothness potential beta = 0.35.
    """
    t0 = time.perf_counter()
    vv_lee, eff_valid, cross_pol = data["vv_lee"], data["effective_valid"], data["cross_pol_gate"]
    t_star = _otsu_threshold(vv_lee, eff_valid)
    struct8 = np.ones((3, 3), dtype=bool)
    seed = (vv_lee < t_star) & eff_valid & cross_pol
    cand = (vv_lee < (t_star + 1.5)) & eff_valid & cross_pol
    L = binary_propagation(seed, structure=struct8, mask=cand)

    data_diff = (vv_lee - (t_star + 1.5)) / tau_db
    data_diff = np.where(cross_pol, data_diff, data_diff + 4.0)
    kernel = np.ones((3, 3), dtype=np.int32)
    kernel[1, 1] = 0

    for _ in range(n_iter):
        n1 = convolve(L.astype(np.int32), kernel, mode="constant", cval=0)
        n0 = 8 - n1
        L_new = ((data_diff + beta * (n0 - n1)) < 0.0) & eff_valid
        if np.array_equal(L_new, L):
            break
        L = L_new

    closed = binary_closing(L, structure=struct8) & eff_valid
    final_mask = _min_area_filter(closed, 0.01)
    return final_mask, t_star, (time.perf_counter() - t0) * 1000.0


def candidate_c1_texture_restrict(data: dict, cov_max: float = 0.15):
    """
    Candidate C1: Local Texture (3x3 Linear-Intensity CoV <= 0.15) Gate on +1.5 dB Margin.
    Tests whether restricting the hysteresis margin to smooth low-CoV pixels improves precision.
    """
    t0 = time.perf_counter()
    vv_lee, eff_valid, cross_pol = data["vv_lee"], data["effective_valid"], data["cross_pol_gate"]
    t_star = _otsu_threshold(vv_lee, eff_valid)
    intensity = 10.0 ** (vv_lee / 10.0)
    mu_loc = uniform_filter(intensity, size=3)
    var_loc = np.maximum(0.0, uniform_filter(intensity ** 2, size=3) - mu_loc ** 2)
    cov_loc = np.sqrt(var_loc) / np.maximum(1e-7, mu_loc)

    struct8 = np.ones((3, 3), dtype=bool)
    seed = (vv_lee < t_star) & eff_valid & cross_pol
    cand = (((vv_lee < (t_star + 1.5)) & (cov_loc <= cov_max)) | (vv_lee < t_star)) & eff_valid & cross_pol
    grown = binary_propagation(seed, structure=struct8, mask=cand)
    closed = binary_closing(grown, structure=struct8) & eff_valid
    final_mask = _min_area_filter(closed, 0.01)
    return final_mask, t_star, (time.perf_counter() - t0) * 1000.0


def candidate_c2_texture_extend(data: dict, cov_max: float = 0.12, slack_db: float = 2.0):
    """
    Candidate C2: Local Texture (CoV <= 0.12) Extended Margin (+2.0 dB).
    Tests extended low-texture expansion and checks downstream FOEN hydrological consistency.
    """
    t0 = time.perf_counter()
    vv_lee, eff_valid, cross_pol = data["vv_lee"], data["effective_valid"], data["cross_pol_gate"]
    t_star = _otsu_threshold(vv_lee, eff_valid)
    intensity = 10.0 ** (vv_lee / 10.0)
    mu_loc = uniform_filter(intensity, size=3)
    var_loc = np.maximum(0.0, uniform_filter(intensity ** 2, size=3) - mu_loc ** 2)
    cov_loc = np.sqrt(var_loc) / np.maximum(1e-7, mu_loc)

    struct8 = np.ones((3, 3), dtype=bool)
    seed = (vv_lee < t_star) & eff_valid & cross_pol
    cand = (
        ((vv_lee < (t_star + 1.5)) | ((vv_lee < (t_star + slack_db)) & (cov_loc <= cov_max)))
        & eff_valid
        & cross_pol
    )
    grown = binary_propagation(seed, structure=struct8, mask=cand)
    closed = binary_closing(grown, structure=struct8) & eff_valid
    final_mask = _min_area_filter(closed, 0.01)
    return final_mask, t_star, (time.perf_counter() - t0) * 1000.0


def candidate_d_hole_fill(data: dict):
    """
    Candidate D: Parameter-Free Morphological Hole-Filling strictly inside M_valid.
    Applies binary_fill_holes after hysteresis + 3x3 closing, then re-intersects M_valid.
    """
    t0 = time.perf_counter()
    vv_lee, eff_valid, cross_pol = data["vv_lee"], data["effective_valid"], data["cross_pol_gate"]
    t_star = _otsu_threshold(vv_lee, eff_valid)
    struct8 = np.ones((3, 3), dtype=bool)
    seed = (vv_lee < t_star) & eff_valid & cross_pol
    cand = (vv_lee < (t_star + 1.5)) & eff_valid & cross_pol
    grown = binary_propagation(seed, structure=struct8, mask=cand)
    closed = binary_closing(grown, structure=struct8) & eff_valid
    filled = binary_fill_holes(closed) & eff_valid
    final_mask = _min_area_filter(filled, 0.01)
    return final_mask, t_star, (time.perf_counter() - t0) * 1000.0


def main():
    scenes = {
        "Faverges Pre": _prepare_scene("lake-faverges", "2018_predrainage", "descending"),
        "Faverges Post": _prepare_scene("lake-faverges", "2018_postdrainage", "ascending"),
        "Gornersee": _prepare_scene("gornersee", "2018_summer", "ascending"),
    }

    candidates = [
        ("Candidate A (Baseline +1.5dB)", candidate_a_baseline),
        ("Candidate B (MRF/ICM beta=0.35)", candidate_b_mrf_icm),
        ("Candidate C1 (CoV<=0.15 restrict +1.5dB)", candidate_c1_texture_restrict),
        ("Candidate C2 (CoV<=0.12 extend +2.0dB)", candidate_c2_texture_extend),
        ("Candidate D (Hole-Fill inside M_valid)", candidate_d_hole_fill),
    ]

    print("=" * 112)
    print("PHASE 1 CONTROLLED SPATIAL REFINEMENT COMPARISON (SINGLE FIXED HYPERPARAMETER SET)")
    print("=" * 112)

    export = {}
    for cname, fn in candidates:
        print(f"\n--- {cname} ---")
        print(f"{'Scene':16s} | {'IoU':>6s} | {'Dice':>6s} | {'Prec':>6s} | {'Rec':>6s} | {'Shad%':>6s} | {'Area(km2)':>9s} | {'CPU(ms)':>8s}")
        print("-" * 82)
        export[cname] = {"scenes": {}}
        for sname, sdata in scenes.items():
            mask, t_star, dt_ms = fn(sdata)
            m = sar_processor.compute_validation_metrics(mask, sdata["opt_gt"], shadow_mask=sdata["shadow_mask"])
            export[cname]["scenes"][sname] = {
                "iou": m["iou_jaccard"],
                "dice": m["dice_coefficient"],
                "precision": m["precision"],
                "recall": m["recall"],
                "shadow_comm_pct": m["shadow_commission_error_pct"],
                "area_km2": m["extracted_area_sqkm"],
                "cpu_ms": round(dt_ms, 2),
            }
            print(
                f"{sname:16s} | {m['iou_jaccard']:6.4f} | {m['dice_coefficient']:6.4f} | "
                f"{m['precision']:6.4f} | {m['recall']:6.4f} | {m['shadow_commission_error_pct']:5.2f}% | "
                f"{m['extracted_area_sqkm']:9.4f} | {dt_ms:8.2f}"
            )

        fav_a = round(export[cname]["scenes"]["Faverges Pre"]["area_km2"], 2)
        v_fav = round((0.035 * ((fav_a * 1e6) ** 1.25)) / 1e6, 2)
        foen = dem_router.run_foen_2219_event_validation(breach_volume_mcm=v_fav, manning_n=0.045)
        mean_iou = round(float(np.mean([export[cname]["scenes"][s]["iou"] for s in scenes])), 4)
        mean_rec = round(float(np.mean([export[cname]["scenes"][s]["recall"] for s in scenes])), 4)
        mean_dice = round(float(np.mean([export[cname]["scenes"][s]["dice"] for s in scenes])), 4)
        export[cname]["summary"] = {
            "mean_iou": mean_iou,
            "mean_dice": mean_dice,
            "mean_recall": mean_rec,
            "faverges_volume_mcm": v_fav,
            "foen_2219_nse": foen["nse"],
            "foen_2219_peak_sim_m3s": foen["peak_sim_m3s"],
        }
        print(
            f"  => Mean IoU={mean_iou:.4f}, Mean Dice={mean_dice:.4f}, Mean Rec={mean_rec:.4f} | "
            f"Fav V={v_fav:.2f} MCM, FOEN NSE={foen['nse']:.4f} (Qp={foen['peak_sim_m3s']:.2f} m3/s)"
        )

    out_path = Path(__file__).resolve().parent / "spatial_refinement_results.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(export, f, indent=2)
    print(f"\n[+] Saved Phase 1 summary to {out_path}")


if __name__ == "__main__":
    main()
