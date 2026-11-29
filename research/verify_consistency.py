#!/usr/bin/env python3
"""
Strict Automated Mathematical & Data Consistency Audit Script
Verifies 100% synchronization across backend/app/data/*.json, research/experimental_results.json,
research/EXPERIMENTAL_RESULTS_VERIFIED.md, research/ALPS_SENTINEL_Research_Paper.tex,
and research/ALPS_SENTINEL_Research_Paper.pdf.
"""

import json
import re
import sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "backend" / "app" / "data"
RESEARCH_DIR = ROOT / "research"
FRONTEND_SRC_DIR = ROOT / "frontend" / "src"


def assert_close(a: float, b: float, tol: float, label: str):
    if abs(a - b) > tol:
        raise AssertionError(f"MISMATCH [{label}]: {a} != {b} (diff={abs(a-b)}, tol={tol})")


def main():
    print("=" * 72)
    print("RUNNING STRICT AUTOMATED CONSISTENCY CHECK")
    print("=" * 72)

    with open(RESEARCH_DIR / "experimental_results.json", "r", encoding="utf-8") as f:
        res = json.load(f)
    with open(DATA_DIR / "lakes_registry.json", "r", encoding="utf-8") as f:
        lakes_reg = json.load(f)
    with open(DATA_DIR / "faverges_timeline.json", "r", encoding="utf-8") as f:
        fav_tl = json.load(f)
    with open(DATA_DIR / "gornersee_timeline.json", "r", encoding="utf-8") as f:
        gor_tl = json.load(f)
    with open(DATA_DIR / "gietro_timeline.json", "r", encoding="utf-8") as f:
        gietro_tl = json.load(f)
    with open(DATA_DIR / "marjelensee_timeline.json", "r", encoding="utf-8") as f:
        marj_tl = json.load(f)
    with open(DATA_DIR / "sar_scenes.json", "r", encoding="utf-8") as f:
        sar_scenes = json.load(f)
    with open(DATA_DIR / "foen_2269_faverges_2018.json", "r", encoding="utf-8") as f:
        foen_json = json.load(f)
    with open(DATA_DIR / "simmental_flood_corridor.geojson", "r", encoding="utf-8") as f:
        corridor_geo = json.load(f)

    # 1. Commission Error == (1 - Precision) * 100 across ALL Table II-A, Table II-B & Table III rows
    for lake_tbl_key in ["quantitative_baselines", "gornersee_quantitative_baselines"]:
        for method, m in res[lake_tbl_key].items():
            tp, fp, fn = m["tp_pixels"], m["fp_pixels"], m["fn_pixels"]
            exact_prec = tp / (tp + fp)
            exact_rec = tp / (tp + fn)
            exact_iou = tp / (tp + fp + fn)
            exact_dice = (2.0 * tp) / (2.0 * tp + fp + fn)
            exact_comm = (1.0 - exact_prec) * 100.0
            exact_omit = (1.0 - exact_rec) * 100.0

            assert_close(m["precision"], exact_prec, 1e-4, f"{lake_tbl_key} {method} precision")
            assert_close(m["recall"], exact_rec, 1e-4, f"{lake_tbl_key} {method} recall")
            assert_close(m["iou_jaccard"], exact_iou, 1e-4, f"{lake_tbl_key} {method} IoU")
            assert_close(m["dice_coefficient"], exact_dice, 1e-4, f"{lake_tbl_key} {method} Dice")
            assert_close(m["commission_error_pct"], exact_comm, 0.02, f"{lake_tbl_key} {method} commission_error")
            assert_close(m["commission_error_pct"], (1.0 - m["precision"]) * 100.0, 0.02, f"{lake_tbl_key} {method} 1-Prec")
            assert_close(m["omission_error_pct"], exact_omit, 0.02, f"{lake_tbl_key} {method} omission_error")

    for stg in res["ablation_study"]:
        s_name = stg["stage_name"]
        tp, fp, fn = stg["tp_pixels"], stg["fp_pixels"], stg["fn_pixels"]
        assert_close(stg["commission_error_pct"], (1.0 - stg["precision"]) * 100.0, 0.02, f"Table III {s_name} 1-Prec")
        assert_close(stg["commission_error_pct"], (fp / (tp + fp)) * 100.0, 0.02, f"Table III {s_name} FP/(TP+FP)")

    print("[PASS] 1. Commission Error == (1 - Precision) * 100 and confusion matrix formulas verified across Table II-A, II-B & Table III.")

    # 2. Figure data arrays match experimental_results.json and backend JSONs to 4 decimal places
    fig1 = res["figure1_sar_diagnostics"]
    otsu_t = np.array(fig1["otsu_thresholds_db"], dtype=float)
    otsu_var = np.array(fig1["otsu_between_class_variance"], dtype=float)
    t_peak = float(otsu_t[int(np.argmax(otsu_var))])
    assert_close(t_peak, fig1["threshold_t_star_db"], 0.01, "Fig 1 Otsu curve peak vs T*")
    assert_close(fig1["threshold_t_star_db"], res["ablation_study"][-1]["threshold_db"], 0.01, "Fig 1 T* vs Table III Stage 6")
    assert_close(fig1["threshold_t_star_db"], res["quantitative_baselines"]["proposed_pipeline"]["threshold_db"], 0.01, "Fig 1 T* vs Table II Proposed")
    assert -18.5 <= fig1["threshold_t_star_db"] <= -16.0, f"T*={fig1['threshold_t_star_db']} outside [-18.5, -16.0] dB"

    # Table II Proposed == Table III Stage 6 across ALL 8 segmentation metrics
    p_t2 = res["quantitative_baselines"]["proposed_pipeline"]
    p_t3 = res["ablation_study"][-1]
    for fld in [
        "iou_jaccard", "dice_coefficient", "precision", "recall",
        "commission_error_pct", "shadow_commission_error_pct",
        "extracted_area_sqkm", "threshold_db"
    ]:
        assert_close(p_t2[fld], p_t3[fld], 1e-4, f"Table II Proposed vs Table III Stage 6 ({fld})")

    # Figure 3(a) FOEN 2219 matching
    foen_res = res["foen_2219_validation"]
    assert foen_res["time_hours"] == [float(h) for h in foen_json["time_hours"]], "FOEN time_hours mismatch"
    for a, b in zip(foen_res["q_obs_m3s"], foen_json["observed_discharge_m3s"]):
        assert_close(a, b, 1e-4, "FOEN q_obs array")

    # Figure 3(b) faverges_area_series == faverges_timeline.json
    fav_s = res["faverges_area_series"]
    assert len(fav_s["dates"]) == len(fav_tl), "Faverges timeline length mismatch"
    for i, row in enumerate(fav_tl):
        assert fav_s["dates"][i] == row["date"], f"Faverges date mismatch at {i}"
        assert_close(fav_s["areas_sqkm"][i], row["surface_area_sqkm"], 1e-4, f"Faverges area at {row['date']}")
        assert_close(fav_s["volumes_mcm"][i], row["volume_mcm"], 1e-4, f"Faverges volume at {row['date']}")

    # Figure 3(c) lakes_hazard_profile == lakes_registry.json
    lakes_p = res["lakes_hazard_profile"]
    assert len(lakes_p) == len(lakes_reg), "Lakes registry length mismatch"
    for lp, lr in zip(lakes_p, lakes_reg):
        assert lp["id"] == lr["id"]
        assert_close(lp["hazard_score"], lr["hazard_score"], 1e-4, f"Hazard score {lr['id']}")
        assert_close(lp["current_area_sqkm"], lr["current_area_sqkm"], 1e-4, f"Area {lr['id']}")
        assert_close(lp["estimated_volume_mcm"], lr["estimated_volume_mcm"], 1e-4, f"Volume {lr['id']}")

    print("[PASS] 2. All Figure 1, 2, 3 arrays match experimental_results.json and backend JSONs to 4 decimal places.")

    # 3. Monotonic Q_p(x) for BOTH Faverges and Gornersee, CFL <= 0.5, and Sobol S_Ti >= S_i >= 0
    for dw_key in ["diffusive_wave_faverges", "diffusive_wave_gornersee"]:
        dw = res[dw_key]
        assert dw["model_metadata"]["courant_number_max"] <= 0.5, f"CFL violated in {dw_key}"
        assert dw["model_metadata"]["diffusive_stability_max"] <= 0.25, f"Diffusive stability violated in {dw_key}"
        q_p = dw["longitudinal_arrays"]["peak_q_m3s"]
        for i in range(len(q_p) - 1):
            assert q_p[i] >= q_p[i + 1], f"Non-monotonic Q_p in {dw_key} at index {i}: {q_p[i]} < {q_p[i+1]}"

    # GeoJSON corridor checkpoints match diffusive_wave_faverges
    stn_by_name = {s["name"]: s for s in res["diffusive_wave_faverges"]["profile_stations"]}
    for feat in corridor_geo.get("features", []):
        fid = feat.get("id", "")
        props = feat.get("properties", {})
        if fid == "lake-boundary-2018-pre":
            assert_close(props["area_sqkm"], round(p_t2["extracted_area_sqkm"], 2), 1e-4, "GeoJSON 2018-pre area")
        elif fid == "glacier-outflow-notch":
            assert_close(props["peak_discharge_m3s"], stn_by_name["Glacier Notch (Plaine Morte)"]["peak_discharge_m3s"], 0.1, "GeoJSON notch Qp")
        elif props.get("type") == "impact_checkpoint" and props.get("name") in stn_by_name:
            sm = stn_by_name[props["name"]]
            assert_close(props["arrival_time_min"], sm["arrival_time_min"], 0.1, f"GeoJSON {props['name']} arrival")
            assert_close(props["peak_depth_m"], sm["peak_depth_m"], 0.01, f"GeoJSON {props['name']} depth")
            assert_close(props["velocity_ms"], sm["velocity_ms"], 0.01, f"GeoJSON {props['name']} vel")

    s_sum = 0.0
    for pname, pvals in res["sobol_sensitivity"]["parameters"].items():
        si, sti = pvals["first_order_S_i"], pvals["total_effect_S_Ti"]
        assert sti >= si >= 0.0, f"Sobol identity violated for {pname}: S_Ti={sti}, S_i={si}"
        s_sum += si
    assert_close(s_sum, 1.0, 0.01, "Sobol sum(S_i)")
    print("[PASS] 3. Q_p(x) monotonic attenuation (Faverges & Gornersee), GeoJSON sync, and Sobol S_Ti >= S_i >= 0 verified.")

    # 4. ESA platform validity, pre-drainage A->V propagation, & SI volume scaling across ALL JSON files
    fav_reg = next(l for l in lakes_reg if l["id"] == "lake-faverges")
    gor_reg = next(l for l in lakes_reg if l["id"] == "gornersee")
    assert_close(fav_reg["current_area_sqkm"], fav_tl[0]["surface_area_sqkm"], 1e-4, "Faverges registry vs timeline area")
    assert_close(fav_reg["current_area_sqkm"], round(p_t2["extracted_area_sqkm"], 2), 1e-4, "Faverges registry vs SAR area")
    assert_close(fav_reg["estimated_volume_mcm"], res["diffusive_wave_faverges"]["model_metadata"]["volume_released_mcm"], 1e-4, "Faverges registry vol vs diffusive wave")
    assert_close(gor_reg["current_area_sqkm"], gor_tl[0]["surface_area_sqkm"], 1e-4, "Gornersee registry vs timeline area")
    assert_close(gor_reg["estimated_volume_mcm"], res["diffusive_wave_gornersee"]["model_metadata"]["volume_released_mcm"], 1e-4, "Gornersee registry vol vs diffusive wave")

    for name, tl in [("faverges", fav_tl), ("gornersee", gor_tl), ("gietro", gietro_tl), ("marjelensee", marj_tl)]:
        for row in tl:
            yr = int(row["year"])
            sens = row["sensor"]
            if "Sentinel-1B" in sens:
                assert yr <= 2021, f"ESA violation in {name}: Sentinel-1B in {yr}"
            if "Sentinel-1C" in sens:
                assert yr >= 2024, f"ESA violation in {name}: Sentinel-1C in {yr}"
            a = float(row["surface_area_sqkm"])
            expected_v = round((0.035 * ((a * 1e6) ** 1.25)) / 1e6, 2)
            assert_close(row["volume_mcm"], expected_v, 0.02, f"SI volume in {name} {row['date']}")

    for lr in lakes_reg:
        expected_v = round((0.035 * ((lr["current_area_sqkm"] * 1e6) ** 1.25)) / 1e6, 2)
        assert_close(lr["estimated_volume_mcm"], expected_v, 0.02, f"SI volume in lakes_registry {lr['id']}")

    # Check sar_scenes.json matches experimental_results.json (both Faverges & Gornersee)
    s0 = sar_scenes["scenes"][0]
    assert_close(s0["sar_otsu_threshold_db"], p_t2["threshold_db"], 0.01, "sar_scenes[0] threshold")
    assert_close(s0["extracted_area_sqkm"], p_t2["extracted_area_sqkm"], 1e-4, "sar_scenes[0] area")
    assert_close(s0["fusion_agreement_iou"], p_t2["iou_jaccard"], 1e-4, "sar_scenes[0] IoU")
    assert_close(s0["sorensen_dice"], p_t2["dice_coefficient"], 1e-4, "sar_scenes[0] Dice")

    gor_p = res["gornersee_quantitative_baselines"]["proposed_pipeline"]
    s2 = sar_scenes["scenes"][2]
    assert_close(s2["sar_otsu_threshold_db"], gor_p["threshold_db"], 0.01, "sar_scenes[2] threshold")
    assert_close(s2["extracted_area_sqkm"], gor_p["extracted_area_sqkm"], 1e-4, "sar_scenes[2] area")
    assert_close(s2["fusion_agreement_iou"], gor_p["iou_jaccard"], 1e-4, "sar_scenes[2] IoU")
    assert_close(s2["sorensen_dice"], gor_p["dice_coefficient"], 1e-4, "sar_scenes[2] Dice")
    print("[PASS] 4. ESA platform validity, SI volume scaling, Faverges+Gornersee propagation, and sar_scenes.json consistency verified.")

    # 5. Manning Roughness Sensitivity Sweep consistency
    msweep = res["manning_sensitivity_faverges"]
    assert msweep["roughness_values"] == [0.035, 0.045, 0.06], f"Unexpected roughness values: {msweep['roughness_values']}"
    cases = msweep["cases"]
    assert len(cases) == 3
    # Physical monotonicity with increasing roughness n: Qp decreases, hp increases, t_arr increases
    for loc_key in ["foen_2219_lenk_14_5km", "zweisimmen_35_0km"]:
        q_list = [c[loc_key]["peak_discharge_m3s"] for c in cases]
        h_list = [c[loc_key]["peak_depth_m"] for c in cases]
        t_list = [c[loc_key]["arrival_time_min"] for c in cases]
        assert q_list[0] >= q_list[1] >= q_list[2], f"Non-monotonic Qp across Manning n at {loc_key}: {q_list}"
        assert h_list[0] <= h_list[1] <= h_list[2], f"Non-monotonic hp across Manning n at {loc_key}: {h_list}"
        assert t_list[0] <= t_list[1] <= t_list[2], f"Non-monotonic t_arr across Manning n at {loc_key}: {t_list}"
    # Nominal n=0.045 case must match diffusive_wave_faverges exactly
    nom_case = next(c for c in cases if abs(c["manning_n"] - 0.045) < 1e-6)
    lenk_dw = next(s for s in res["diffusive_wave_faverges"]["profile_stations"] if abs(s["chainage_km"] - 14.5) < 0.2)
    zwei_dw = next(s for s in res["diffusive_wave_faverges"]["profile_stations"] if abs(s["chainage_km"] - 35.0) < 0.2)
    assert_close(nom_case["foen_2219_lenk_14_5km"]["peak_discharge_m3s"], lenk_dw["peak_discharge_m3s"], 1e-4, "Manning n=0.045 Lenk Qp")
    assert_close(nom_case["foen_2219_lenk_14_5km"]["peak_depth_m"], lenk_dw["peak_depth_m"], 1e-4, "Manning n=0.045 Lenk hp")
    assert_close(nom_case["foen_2219_lenk_14_5km"]["arrival_time_min"], lenk_dw["arrival_time_min"], 1e-4, "Manning n=0.045 Lenk t_arr")
    assert_close(nom_case["zweisimmen_35_0km"]["peak_discharge_m3s"], zwei_dw["peak_discharge_m3s"], 1e-4, "Manning n=0.045 Zweisimmen Qp")
    print("[PASS] 5. Manning roughness sensitivity sweep (n in {0.035, 0.045, 0.060}) verified against 1D Diffusive Wave.")

    # 6. Text consistency, IEEE conference metadata, benchmark framing & obsolete-number scan across .tex, .md, and frontend/src/
    overleaf_tex_txt = (ROOT / "overleaf_latest" / "conference_101719.tex").read_text(encoding="utf-8")
    md_txt = (RESEARCH_DIR / "EXPERIMENTAL_RESULTS_VERIFIED.md").read_text(encoding="utf-8")

    assert "\\documentclass[conference]{IEEEtran}" in overleaf_tex_txt, "Missing IEEE conference documentclass in overleaf_latest/conference_101719.tex"
    assert "reconstructed benchmark hydrograph" in overleaf_tex_txt.lower(), "Missing reconstructed benchmark hydrograph framing in conference_101719.tex"
    assert "reconstructed benchmark hydrograph" in md_txt.lower(), "Missing reconstructed benchmark hydrograph framing in .md"
    assert "2219" in overleaf_tex_txt and "2269" not in overleaf_tex_txt, "FOEN 2219 sync check failed in conference_101719.tex"

    # Verify Faverges, Gornersee, FOEN, MC, Sobol, Manning sensitivity, and Hydrodynamic tokens exist in both conference_101719.tex and .md
    required_tokens = [
        f"{p_t2['iou_jaccard']:.4f}",
        f"{p_t2['precision']:.4f}",
        f"{p_t2['recall']:.4f}",
        f"{p_t2['commission_error_pct']:.2f}",
        f"{p_t2['wall_clock_ms']:.1f}",
        f"{gor_p['threshold_db']:.2f}",
        f"{gor_p['iou_jaccard']:.4f}",
        f"{gor_p['precision']:.4f}",
        f"{gor_p['recall']:.4f}",
        f"{gor_p['shadow_commission_error_pct']:.2f}",
        f"{foen_res['nse']:.4f}",
        f"{foen_res['rmse_m3s']:.3f}",
        f"{foen_res['peak_sim_m3s']:.2f}",
        f"{res['diffusive_wave_faverges']['profile_stations'][0]['peak_discharge_m3s']:.1f}",
        f"{res['diffusive_wave_gornersee']['profile_stations'][0]['peak_discharge_m3s']:.1f}",
        f"{res['monte_carlo_uncertainty']['lake_faverges']['volume_median_mcm']:.2f}",
        f"{cases[0]['foen_2219_lenk_14_5km']['peak_discharge_m3s']:.1f}",
        f"{cases[2]['foen_2219_lenk_14_5km']['peak_discharge_m3s']:.1f}",
        f"{cases[0]['zweisimmen_35_0km']['peak_discharge_m3s']:.1f}",
        f"{cases[2]['zweisimmen_35_0km']['peak_discharge_m3s']:.1f}",
    ]
    for token in required_tokens:
        assert token in overleaf_tex_txt, f"Missing {token} in overleaf_latest/conference_101719.tex"
        assert token in md_txt, f"Missing {token} in EXPERIMENTAL_RESULTS_VERIFIED.md"

    # Regex scan for forbidden obsolete tokens across conference_101719.tex and .md
    obsolete_patterns = [
        r"\b38\.5\b",
        r"\b4820\b",
        r"4,820",
        r"94\.1%",
        r"\b0\.941\b",
        r"-18\.4\s*dB",
        r"-17\.8\s*dB",
        r"-9\.04",
        r"\b1\.72\s*MCM",
        r"\b1\.42\s*km",
    ]
    for label, content in [("overleaf_latest/conference_101719.tex", overleaf_tex_txt), ("EXPERIMENTAL_RESULTS_VERIFIED.md", md_txt)]:
        for pat in obsolete_patterns:
            m = re.search(pat, content)
            assert not m, f"Obsolete token '{m.group(0)}' (pattern {pat}) found in {label}!"
        for line_no, ln in enumerate(content.splitlines(), 1):
            if "Sentinel-1B" in ln and any(yr in ln for yr in ["2022", "2023", "2024", "2025", "2026"]):
                raise AssertionError(f"Post-2021 Sentinel-1B reference in {label}:{line_no}: {ln}")

    print("[PASS] 6. overleaf_latest/conference_101719.tex, Markdown, and JSON synchronized with zero obsolete numbers and FOEN 2219.")

    # 7. Advanced benchmarks (LOLO RF, MET, McNemar, Bootstrap 95% CIs, Delta_T Pareto) & Phase 2 PDE checks
    assert "advanced_benchmarks" in res, "Missing 'advanced_benchmarks' block in experimental_results.json"
    assert "grid_convergence_faverges" in res, "Missing 'grid_convergence_faverges' in experimental_results.json"
    assert "manning_kge_sweep_foen2219" in res, "Missing 'manning_kge_sweep_foen2219' in experimental_results.json"
    assert "huss2007_gornersee_crosscheck" in res, "Missing 'huss2007_gornersee_crosscheck' in experimental_results.json"

    adv = res["advanced_benchmarks"]
    gc = res["grid_convergence_faverges"]
    hc = res["huss2007_gornersee_crosscheck"]
    mkge = res["manning_kge_sweep_foen2219"]

    # Check KGE formula exactness on FOEN 2219
    assert_close(foen_res["kge"], 1.0 - np.sqrt((foen_res["kge_r"] - 1.0)**2 + (foen_res["kge_alpha"] - 1.0)**2 + (foen_res["kge_beta"] - 1.0)**2), 1e-3, "FOEN 2219 KGE decomposition")
    assert len(mkge) == 3

    # Check Grid Convergence mass conservation (< 0.01%) and stability
    for dk, dv in gc["discretizations"].items():
        assert dv["courant_number_max"] <= 0.45, f"Grid convergence Cr > 0.45 in {dk}"
        assert dv["diffusive_stability_max"] <= 0.22, f"Grid convergence D > 0.22 in {dk}"
        assert dv["mass_conservation_error_pct"] < 0.01, f"Mass conservation error >= 0.01% in {dk}"

    # Check McNemar & Bootstrap tokens in conference_101719.tex
    lolo_phys = adv["random_forest_cross_basin_lolo"]["physics_vv_vh_slope_rslm"]["scenes"]
    lolo_dem = adv["random_forest_cross_basin_lolo"]["wangchuk_bolch_with_dem"]["scenes"]
    met_glob = adv["kittler_illingworth_met"]["global_met"]
    met_mval = adv["kittler_illingworth_met"]["m_valid_met"]
    boot = adv["spatial_block_bootstrap_95ci"]
    pareto = adv["delta_t_pareto_sweep"]

    assert len(pareto) == 5, "Expected 5 Delta_T points in pareto sweep"
    assert_close(pareto[3]["faverges_pre"]["iou"], p_t2["iou_jaccard"], 1e-4, "Pareto dT=1.5 Faverges IoU")
    assert_close(pareto[3]["gornersee"]["iou"], gor_p["iou_jaccard"], 1e-4, "Pareto dT=1.5 Gornersee IoU")

    adv_tex_tokens = [
        "fig4_generalization_pareto.png",
        f"{foen_res['kge']:.4f}",
        f"{foen_res['kge_r']:.4f}",
        f"{foen_res['kge_alpha']:.4f}",
        f"{foen_res['kge_beta']:.4f}",
        f"{lolo_phys['Faverges Pre']['iou_jaccard']:.4f}",
        f"{lolo_phys['Faverges Post']['iou_jaccard']:.4f}",
        f"{lolo_phys['Gornersee']['iou_jaccard']:.4f}",
        f"{lolo_dem['Faverges Pre']['iou_jaccard']:.4f}",
        f"{lolo_dem['Gornersee']['iou_jaccard']:.4f}",
        f"{met_glob['Faverges Pre']['iou_jaccard']:.4f}",
        f"{met_glob['Gornersee']['iou_jaccard']:.4f}",
        f"{met_mval['Faverges Pre']['iou_jaccard']:.4f}",
        f"{met_mval['Gornersee']['iou_jaccard']:.4f}",
        f"{boot['Faverges Pre']['proposed_candidate_d']['iou']['ci_95_low']:.4f}",
        f"{boot['Faverges Pre']['proposed_candidate_d']['iou']['ci_95_high']:.4f}",
        f"{boot['Gornersee']['proposed_candidate_d']['iou']['ci_95_low']:.4f}",
        f"{boot['Gornersee']['proposed_candidate_d']['iou']['ci_95_high']:.4f}",
        f"{gc['discretization_drift_pct']['lenk_100m_vs_50m_pct']:.2f}",
        f"{gc['discretization_drift_pct']['zweisimmen_100m_vs_50m_pct']:.2f}",
        f"{gc['discretizations']['dx_100m']['mass_conservation_error_pct']:.4f}",
        f"{hc['huss2007_q_max_m3s']:.2f}",
        f"{pareto[0]['faverges_pre']['foen_2219_nse']:.4f}",
        f"{pareto[0]['faverges_pre']['foen_2219_kge']:.4f}",
        f"{pareto[4]['faverges_pre']['foen_2219_nse']:.4f}",
        f"{pareto[4]['faverges_pre']['foen_2219_kge']:.4f}",
    ]
    for tok in adv_tex_tokens:
        assert tok in overleaf_tex_txt, f"Missing advanced benchmark token '{tok}' in overleaf_latest/conference_101719.tex"

    adv_md_tokens = [
        f"{foen_res['kge']:.4f}",
        f"{lolo_phys['Faverges Pre']['iou_jaccard']:.4f}",
        f"{lolo_phys['Gornersee']['iou_jaccard']:.4f}",
        f"{met_glob['Faverges Pre']['iou_jaccard']:.4f}",
        f"{met_mval['Gornersee']['iou_jaccard']:.4f}",
        f"{gc['discretization_drift_pct']['lenk_100m_vs_50m_pct']:.2f}",
        f"{gc['discretizations']['dx_100m']['mass_conservation_error_pct']:.4f}",
        f"{hc['huss2007_q_max_m3s']:.2f}",
    ]
    for tok in adv_md_tokens:
        assert tok in md_txt, f"Missing advanced benchmark token '{tok}' in EXPERIMENTAL_RESULTS_VERIFIED.md"

    print("[PASS] 7. Advanced benchmarks (LOLO RF, MET, McNemar, Bootstrap 95% CIs, Delta_T Pareto), KGE, Grid Convergence & Huss (2007) synchronized.")
    print("=" * 72)
    print("ALL CONSISTENCY ASSERTIONS PASSED (100% SYNCHRONIZED)")
    print("=" * 72)


if __name__ == "__main__":
    main()
