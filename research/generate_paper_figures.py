#!/usr/bin/env python3
"""
Generates 300-DPI publication-grade figures directly from real GeoTIFF rasters,
DEM routing outputs, and research/experimental_results.json into overleaf_latest/.
"""

import json
import sys
from pathlib import Path
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as patches
from matplotlib.patches import FancyBboxPatch
from matplotlib.colors import ListedColormap
from matplotlib.gridspec import GridSpec

PROJECT_ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = PROJECT_ROOT / "backend"
OVERLEAF_DIR = PROJECT_ROOT / "overleaf_latest"
RESEARCH_DIR = PROJECT_ROOT / "research"
sys.path.insert(0, str(BACKEND_DIR))

from app.services.stac_service import stac_service
from app.services.sar_processor import sar_processor
from app.services.dem_router import dem_router

plt.rcParams["font.family"] = "DejaVu Sans"
plt.rcParams["axes.edgecolor"] = "#334155"
plt.rcParams["axes.linewidth"] = 0.8


def generate_flowchart(res: dict):
    """Regenerates flowchart_alps_sentinel.png with 100% synchronized current metrics."""
    p_fav = res["quantitative_baselines"]["proposed_pipeline"]
    p_gor = res["gornersee_quantitative_baselines"]["proposed_pipeline"]
    dw_fav = res["diffusive_wave_faverges"]["model_metadata"]
    foen = res["foen_2219_validation"]
    t_lo = min(p_fav["wall_clock_ms"], p_gor["wall_clock_ms"])
    t_hi = max(p_fav["wall_clock_ms"], p_gor["wall_clock_ms"])

    fig, ax = plt.subplots(figsize=(14.0, 8.2), dpi=300)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis("off")

    ax.text(
        50, 96.5,
        "ALPS-SENTINEL Physics-Guided Earth Observation & Flood Routing Pipeline",
        ha="center", va="center", fontsize=14, fontweight="bold", color="#0f172a"
    )

    def draw_box(x, y, w, h, title, body, header_color, bg_color, edge_color):
        outer = FancyBboxPatch(
            (x, y), w, h, boxstyle="round,pad=0.3,rounding_size=1.2",
            facecolor=bg_color, edgecolor=edge_color, linewidth=1.6, zorder=2
        )
        ax.add_patch(outer)
        hdr_h = 5.0
        hdr = FancyBboxPatch(
            (x, y + h - hdr_h), w, hdr_h, boxstyle="round,pad=0.3,rounding_size=1.0",
            facecolor=header_color, edgecolor=edge_color, linewidth=1.2, zorder=3
        )
        ax.add_patch(hdr)
        ax.text(x + w / 2, y + h - hdr_h / 2, title, ha="center", va="center",
                fontsize=9.5, fontweight="bold", color="white", zorder=4)
        ax.text(x + w / 2, y + (h - hdr_h) / 2, body, ha="center", va="center",
                fontsize=8.2, color="#0f172a", linespacing=1.42, zorder=4)

    def arrow(x1, y1, x2, y2, color="#334155", label=None, lx=None, ly=None):
        ax.annotate(
            "", xy=(x2, y2), xytext=(x1, y1),
            arrowprops=dict(arrowstyle="-|>,head_width=0.45,head_length=0.7", color=color, lw=1.6),
            zorder=5
        )
        if label:
            ax.text(
                lx if lx is not None else (x1 + x2) / 2,
                ly if ly is not None else (y1 + y2) / 2,
                label, ha="center", va="center", fontsize=7.6, fontweight="bold", color=color,
                bbox=dict(boxstyle="round,pad=0.22", facecolor="white", edgecolor=color, lw=0.8),
                zorder=6
            )

    # Column 1: Inputs
    draw_box(2.5, 68, 20.5, 22, "1a. Sentinel-1 IW GRD",
             "VV + VH Amplitude (10 m)\n$f_0 = 5.405$ GHz, $\\lambda = 5.55$ cm\nAsc. (78°) / Desc. (282°)",
             "#1d63b8", "#eff6ff", "#1e40af")
    draw_box(2.5, 38, 20.5, 22, "1b. Copernicus GLO-30 DEM",
             "Lake Basin (10 m) & Corridor (30 m)\nSlope $\\theta$, Aspect $\\psi_{\\mathrm{asp}}$\nChannel $S_0(x),\\ b(x)$",
             "#0f766e", "#f0fdfa", "#115e59")
    draw_box(2.5, 8, 20.5, 22, "1c. Sentinel-2 L2A MSI",
             "B03 (560 nm) & B11 (1610 nm)\nBilinearly aligned to 10 m DEM\nCloud-free reference passes",
             "#15803d", "#f0fdf4", "#166534")

    # Column 2: Preprocessing & Masking
    draw_box(27.0, 68, 22.0, 22, "2. SAR Calibration & Lee Filter",
             "Eq. (1): $\\sigma_0 = 10\\log_{10}(\\mathrm{DN}^2) - C_{\\mathrm{cal}}$\n$C_{\\mathrm{cal}} = 62.5$ dB (ESA GRDH)\nEq. (2): $7\\times 7$ Lee ($N_{\\mathrm{looks}}=4.4$)",
             "#1e4e79", "#f0f9ff", "#1e3a8a")
    draw_box(27.0, 38, 22.0, 22, "3. Orbit-Aware RSLM & Slope",
             "Eq. (3): $\\cos\\theta_{\\mathrm{loc}} = \\sin\\theta_i\\sin\\theta\\cos(\\Delta\\phi)$\n$+ \\cos\\theta_i\\cos\\theta$ ($\\theta_i = 38^\\circ$)\nEq. (4): $\\theta \\leq 6^\\circ \\wedge \\mathrm{RSLM}=0$",
             "#0f766e", "#f0fdfa", "#115e59")
    draw_box(27.0, 8, 22.0, 22, "4. Optical MNDWI Reference",
             "Eq. (5): $\\mathrm{MNDWI} = \\frac{\\rho_{\\mathrm{Green}} - \\rho_{\\mathrm{SWIR}}}{\\rho_{\\mathrm{Green}} + \\rho_{\\mathrm{SWIR}}}$\nWater: MNDWI $> 0.14 \\wedge \\theta \\leq 6^\\circ$\nIoU, Dice, Prec., Rec., Shad. Err.",
             "#15803d", "#f0fdf4", "#166534")

    # Column 3: Segmentation, Risk & Inflow
    draw_box(53.5, 65, 22.0, 25, "5. Otsu, Hysteresis & Hole-Fill",
             "Eq. (6): $T^* = \\arg\\max_t \\sigma_b^2(t)$\nDual-Pol: $\\gamma_{\\mathrm{VH/VV}} < -6$ dB\n(or $\\sigma_{0,\\mathrm{VH}} < -25$ dB)\nHyst. $+1.5$ dB + $M_{\\mathrm{valid}}$ Hole-Fill",
             "#b45309", "#fffbeb", "#92400e")
    draw_box(53.5, 34, 22.0, 24, "6. Volume, MC & Sobol Risk",
             "Eq. (7): $V = 0.035\\,A^{1.25}$ (10k MC)\nEq. (8): $R_{\\mathrm{GLOF}} = \\sum w_k X_{k,n}$\n($\\mathbf{w}=[0.30, 0.25, 0.25, 0.20]$)\nEqs. (9-10): Sobol $S_i, S_{Ti}$ (16k)",
             "#6d28d9", "#f5f3ff", "#5b21b6")
    draw_box(53.5, 8, 22.0, 20, "7. Subglacial Conduit Peak",
             f"Nye-Clarke Scaling:\n$Q_{{\\mathrm{{peak}}}} = 0.02736\\,V^{{0.56}}$\nFaverges: {dw_fav['initial_peak_discharge_m3s']:.1f} m$^3$/s ({dw_fav['volume_released_mcm']:.2f} MCM)",
             "#b91c1c", "#fef2f2", "#991b1b")

    # Column 4: Hydrodynamic Routing & Decision Support
    draw_box(79.0, 42, 19.2, 48, "8. 1D Diffusive Wave Solver",
             f"Eq. (11): $\\frac{{\\partial Q}}{{\\partial t}} + c_k\\frac{{\\partial Q}}{{\\partial x}} = D_h\\frac{{\\partial^2 Q}}{{\\partial x^2}}$\n$c_k = \\frac{{5}}{{3}}v$ (Manning NR)\n$n \\in \\{{0.035, 0.045, 0.060\\}}$\n$\\mathrm{{Cr}} \\leq 0.45,\\ \\frac{{D_h\\Delta t}}{{\\Delta x^2}} \\leq 0.22$\n\nOutputs:\n- Peak $Q_p(x)$, Stage $h_p(x)$\n- Arrival $t_{{\\mathrm{{arr}}}}(x)$, Froude Fr\n- FOEN Val. (NSE={foen['nse']:.4f})",
             "#991b1b", "#fef2f2", "#7f1d1d")
    draw_box(79.0, 8, 19.2, 28, "9. Decision Support",
             f"- Hazard Tier (CRITICAL / ELEV.)\n- 95% Volume Confidence Bounds\n- Evacuation Lead Time ($t_{{\\mathrm{{arr}}}}$)\n- {t_lo:.1f}-{t_hi:.1f} ms CPU / Zero-GPU",
             "#1e293b", "#f8fafc", "#0f172a")

    # Arrows
    arrow(23.3, 79, 26.7, 79)
    arrow(23.3, 49, 26.7, 49)
    arrow(23.3, 19, 26.7, 19)
    arrow(49.3, 79, 53.2, 79)
    arrow(38.0, 37.7, 38.0, 30.6, color="#0f766e", label="$\\theta \\leq 6^\\circ$", lx=40.3, ly=34.0)

    # RSLM -> Box 5 (M_valid)
    ax.plot([49.3, 51.4, 51.4, 53.2], [51.0, 51.0, 72.5, 72.5], color="#0f766e", lw=1.6, zorder=5)
    arrow(51.4, 72.5, 53.2, 72.5, color="#0f766e")
    ax.text(51.4, 63.0, "$M_{\\mathrm{valid}}$", ha="center", va="center", fontsize=7.6, fontweight="bold",
            color="#0f766e", bbox=dict(boxstyle="round,pad=0.2", facecolor="white", edgecolor="#0f766e", lw=0.8), zorder=6)

    # Box 4 -> Box 5 (Val.)
    ax.plot([49.3, 52.3, 52.3, 53.2], [19.0, 19.0, 68.5, 68.5], color="#15803d", lw=1.5, zorder=5)
    arrow(52.3, 68.5, 53.2, 68.5, color="#15803d")
    ax.text(51.4, 24.5, "Val.", ha="center", va="center", fontsize=7.6, fontweight="bold",
            color="#15803d", bbox=dict(boxstyle="round,pad=0.2", facecolor="white", edgecolor="#15803d", lw=0.8), zorder=6)

    # Box 3 -> Box 8 (S0, b) routed cleanly at y=60.5 with label left of Box 5-6 stem
    arrow(49.3, 60.5, 78.7, 60.5, color="#0f766e", label="$S_0(x),\\ b(x)$", lx=57.8, ly=60.5)

    # Column 3 vertical
    arrow(64.5, 64.7, 64.5, 58.6, color="#334155", label="$A_{\\mathrm{lake}}$", lx=67.6, ly=62.5)
    arrow(64.5, 33.7, 64.5, 28.6, color="#334155", label="$V_{\\mathrm{lake}}$", lx=67.4, ly=31.2)

    # Box 7 -> Box 8 (Q_in)
    ax.plot([75.8, 77.3, 77.3, 78.7], [18.0, 18.0, 56.0, 56.0], color="#b91c1c", lw=1.6, zorder=5)
    arrow(77.3, 56.0, 78.7, 56.0, color="#b91c1c")
    ax.text(77.3, 38.0, "$Q_{\\mathrm{in}}(t)$", ha="center", va="center", fontsize=7.6, fontweight="bold",
            color="#b91c1c", bbox=dict(boxstyle="round,pad=0.2", facecolor="white", edgecolor="#b91c1c", lw=0.8), zorder=6)

    # Box 6 -> Box 9 (R_GLOF)
    ax.plot([75.8, 76.7, 76.7, 78.7], [44.0, 44.0, 23.0, 23.0], color="#6d28d9", lw=1.5, zorder=5)
    arrow(76.7, 23.0, 78.7, 23.0, color="#6d28d9")
    ax.text(76.7, 28.0, "$R_{\\mathrm{GLOF}}$", ha="center", va="center", fontsize=7.6, fontweight="bold",
            color="#6d28d9", bbox=dict(boxstyle="round,pad=0.2", facecolor="white", edgecolor="#6d28d9", lw=0.8), zorder=6)

    # Box 8 -> Box 9
    arrow(88.6, 41.7, 88.6, 36.6, color="#334155")

    out_path = OVERLEAF_DIR / "flowchart_alps_sentinel.png"
    fig.savefig(out_path, dpi=300, bbox_inches="tight", facecolor="white")
    plt.close(fig)
    print(f"[+] Saved {out_path}")


def _extract_lake_layers(lake_id: str, scene_key: str, default_orbit: str):
    vv_raw, vh_raw, s1_meta = stac_service.load_s1_rasters(lake_id, scene_key=scene_key)
    b03, b11, _ = stac_service.load_s2_rasters(lake_id, scene_key=scene_key)
    dem, _ = stac_service.load_dem_raster(lake_id, corridor=False)
    vv_raw, vh_raw, b03, b11, dem = sar_processor.align_shapes([vv_raw, vh_raw, b03, b11, dem])

    vv_db = sar_processor.calibrate_to_sigma0_db(vv_raw, "VV")
    vh_db = sar_processor.calibrate_to_sigma0_db(vh_raw, "VH")
    vv_lee = sar_processor.enhanced_lee_filter(vv_db, kernel_size=7, n_looks=4.4)
    vh_lee = sar_processor.enhanced_lee_filter(vh_db, kernel_size=7, n_looks=4.4)

    rslm = sar_processor.compute_rslm(dem, orbit_state=s1_meta.get("orbit_state", default_orbit), slope_gate_deg=6.0)
    mndwi, opt_gt = sar_processor.compute_optical_mndwi(b03, b11, slope_deg=rslm["slope_deg"], threshold=0.14)

    # Core Otsu (Stage 6: hysteresis=0, opening=True, hole_fill=False)
    core_mask, t_star, _, _ = sar_processor.compute_bivariate_otsu_segmentation(
        vv_lee, vh_lee, rslm["valid_mask"], min_area_km2=0.01, hysteresis_slack_db=0.0,
        use_opening=True, use_hole_fill=False
    )
    # Proposed Full (Stage 7: hysteresis=+1.5 dB, closing, hole_fill=True)
    prop_mask, _, _, _ = sar_processor.compute_bivariate_otsu_segmentation(
        vv_lee, vh_lee, rslm["valid_mask"], min_area_km2=0.01, hysteresis_slack_db=1.5,
        use_opening=False, use_hole_fill=True
    )
    metrics = sar_processor.compute_validation_metrics(prop_mask, opt_gt, shadow_mask=~rslm["valid_mask"])
    return {
        "vv_lee": vv_lee,
        "slope_deg": rslm["slope_deg"],
        "valid_mask": rslm["valid_mask"],
        "shadow_layover": rslm["terrain_exclusion"],
        "mndwi": mndwi,
        "opt_gt": opt_gt,
        "core_mask": core_mask,
        "prop_mask": prop_mask,
        "t_star": t_star,
        "metrics": metrics,
    }


def _add_scale_bar(ax, width_px: int, height_px: int, bar_px: int = 100, label: str = "1.0 km"):
    x0 = width_px * 0.05
    y0 = height_px * 0.91
    ax.plot([x0, x0 + bar_px], [y0, y0], color="white", lw=3.2, solid_capstyle="butt", zorder=10)
    ax.plot([x0, x0 + bar_px], [y0, y0], color="#0f172a", lw=1.6, solid_capstyle="butt", zorder=11)
    ax.text(x0 + bar_px / 2, y0 - height_px * 0.035, label, color="white", fontsize=8.0, fontweight="bold",
            ha="center", va="bottom",
            bbox=dict(boxstyle="round,pad=0.14", facecolor="#0f172a", alpha=0.72, edgecolor="none"), zorder=12)


def generate_fig2(res: dict):
    """Generates fig2_segmentation_comparison.png (2x4 multi-panel spatial comparison, 300 DPI)."""
    fav = _extract_lake_layers("lake-faverges", "2018_predrainage", "descending")
    gor = _extract_lake_layers("gornersee", "2018_summer", "ascending")

    fig, axes = plt.subplots(2, 4, figsize=(16.0, 7.0), dpi=300)
    fig.subplots_adjust(wspace=0.30, hspace=0.30, left=0.04, right=0.97, top=0.90, bottom=0.09)

    rows = [
        ("Lake Faverges (2018-07-26 S1A)", fav, ["(a)", "(b)", "(c)", "(d)"]),
        ("Gornersee (2018-08-15 S1A/S2B)", gor, ["(e)", "(f)", "(g)", "(h)"]),
    ]

    for r_idx, (row_label, d, tags) in enumerate(rows):
        h, w = d["vv_lee"].shape

        # Col 0: Calibrated VV backscatter
        ax = axes[r_idx, 0]
        vv_disp = np.where(d["vv_lee"] > -45.0, d["vv_lee"], np.nan)
        im0 = ax.imshow(vv_disp, cmap="Greys_r", vmin=-26, vmax=-6)
        ax.set_title(f"{tags[0]} S1 VV $\\sigma_0$ (dB)\n$T^* = {d['t_star']:.2f}$ dB", fontsize=10, fontweight="bold", pad=6)
        cb0 = fig.colorbar(im0, ax=ax, fraction=0.046, pad=0.03)
        cb0.ax.tick_params(labelsize=8)
        cb0.set_label("dB", fontsize=8.5)
        _add_scale_bar(ax, w, h)
        ax.set_ylabel(row_label, fontsize=10.5, fontweight="bold", labelpad=8)
        ax.set_xticks([]); ax.set_yticks([])

        # Col 1: DEM Slope + RSLM M_valid
        ax = axes[r_idx, 1]
        slope_clip = np.clip(d["slope_deg"], 0, 45)
        im1 = ax.imshow(slope_clip, cmap="terrain", vmin=0, vmax=45)
        # Overlay M_valid contour / highlight
        valid_overlay = np.ma.masked_where(~d["valid_mask"], np.ones_like(slope_clip))
        ax.imshow(valid_overlay, cmap=ListedColormap(["#06b6d4"]), alpha=0.42)
        valid_pct = float(np.mean(d["valid_mask"]) * 100.0)
        ax.set_title(f"{tags[1]} DEM Slope & $M_{{\\mathrm{{valid}}}}$\nValid $\\theta\\leq 6^\\circ\\wedge$RSLM=0 ({valid_pct:.1f}%)",
                     fontsize=10, fontweight="bold", pad=6)
        cb1 = fig.colorbar(im1, ax=ax, fraction=0.046, pad=0.03)
        cb1.ax.tick_params(labelsize=8)
        cb1.set_label("Slope (°)", fontsize=8.5)
        ax.set_xticks([]); ax.set_yticks([])

        # Col 2: Optical MNDWI GT
        ax = axes[r_idx, 2]
        im2 = ax.imshow(np.clip(d["mndwi"], -0.6, 0.9), cmap="RdYlBu", vmin=-0.5, vmax=0.8)
        gt_contour = d["opt_gt"].astype(float)
        ax.contour(gt_contour, levels=[0.5], colors=["#0f172a"], linewidths=0.9)
        gt_area = d["metrics"]["ground_truth_area_sqkm"]
        ax.set_title(f"{tags[2]} S2 MNDWI Reference\nGT Area = {gt_area:.2f} km$^2$", fontsize=10, fontweight="bold", pad=6)
        cb2 = fig.colorbar(im2, ax=ax, fraction=0.046, pad=0.03)
        cb2.ax.tick_params(labelsize=8)
        cb2.set_label("MNDWI", fontsize=8.5)
        ax.set_xticks([]); ax.set_yticks([])

        # Col 3: Overlay Core Otsu vs Proposed (Hysteresis + Hole-Fill) + GT contour
        ax = axes[r_idx, 3]
        ax.imshow(vv_disp, cmap="Greys_r", vmin=-26, vmax=-6)
        # Core Otsu in cyan; Added by Hysteresis+HoleFill in bright amber/orange
        added = d["prop_mask"] & (~d["core_mask"])
        ax.imshow(np.ma.masked_where(~d["core_mask"], np.ones_like(vv_disp)),
                  cmap=ListedColormap(["#0ea5e9"]), alpha=0.72)
        ax.imshow(np.ma.masked_where(~added, np.ones_like(vv_disp)),
                  cmap=ListedColormap(["#f59e0b"]), alpha=0.85)
        ax.contour(gt_contour, levels=[0.5], colors=["#ef4444"], linewidths=0.85, linestyles="--")
        m = d["metrics"]
        ax.set_title(
            f"{tags[3]} Core vs. Proposed ({m['extracted_area_sqkm']:.2f} km$^2$)\n"
            f"IoU={m['iou_jaccard']:.3f} | Prec={m['precision']*100:.1f}% | Rec={m['recall']*100:.1f}% | Shad=0%",
            fontsize=8.8, fontweight="bold", pad=6
        )
        ax.set_xticks([]); ax.set_yticks([])

    # Shared legend for Col 3 at bottom
    legend_handles = [
        patches.Patch(facecolor="#06b6d4", alpha=0.5, edgecolor="none", label="Valid Basin $M_{\\mathrm{valid}}$ (Col. 2)"),
        patches.Patch(facecolor="#0ea5e9", alpha=0.8, edgecolor="none", label="Core Otsu ($<T^*$)"),
        patches.Patch(facecolor="#f59e0b", alpha=0.9, edgecolor="none", label="Hysteresis (+1.5 dB) & Hole-Fill Recovery"),
        plt.Line2D([0], [0], color="#ef4444", lw=1.4, ls="--", label="Sentinel-2 MNDWI GT Boundary"),
    ]
    fig.legend(handles=legend_handles, loc="lower center", ncol=4, fontsize=9.5, frameon=True,
               facecolor="white", edgecolor="#cbd5e1", bbox_to_anchor=(0.5, 0.005))

    out_path = OVERLEAF_DIR / "fig2_segmentation_comparison.png"
    fig.savefig(out_path, dpi=300, bbox_inches="tight", facecolor="white")
    plt.close(fig)
    print(f"[+] Saved {out_path}")


def generate_fig3(res: dict):
    """Generates fig3_hydrograph_sensitivity.png (2-panel hydrodynamic & sensitivity validation, 300 DPI)."""
    foen = res["foen_2219_validation"]
    msweep = res["manning_sensitivity_faverges"]
    sobol = res["sobol_sensitivity"]["parameters"]
    lakes = res["lakes_hazard_profile"]

    v_mcm = msweep["volume_released_mcm"]
    foen_035 = dem_router.run_foen_2219_event_validation(breach_volume_mcm=v_mcm, manning_n=0.035)
    foen_060 = dem_router.run_foen_2219_event_validation(breach_volume_mcm=v_mcm, manning_n=0.060)

    t_hr = np.array(foen["time_hours"], dtype=float)
    q_obs = np.array(foen["q_obs_m3s"], dtype=float)
    q_nom = np.array(foen["q_sim_m3s"], dtype=float)
    q_lo = np.minimum(np.array(foen_035["q_sim_m3s"]), np.array(foen_060["q_sim_m3s"]))
    q_hi = np.maximum(np.array(foen_035["q_sim_m3s"]), np.array(foen_060["q_sim_m3s"]))

    fig = plt.figure(figsize=(13.4, 5.2), dpi=300)
    gs = GridSpec(2, 2, width_ratios=[1.12, 1.0], height_ratios=[1.0, 1.0], wspace=0.48, hspace=0.52)

    # Panel (a): Left column spanning both rows
    ax_a = fig.add_subplot(gs[:, 0])
    ax_a.fill_between(t_hr, q_lo, q_hi, color="#38bdf8", alpha=0.32,
                      label=r"Manning Envelope ($n \in [0.035, 0.060]$)")
    ax_a.plot(t_hr, q_nom, color="#0284c7", lw=2.3,
              label=rf"1D Diffusive Wave ($n=0.045$, $Q_p={foen['peak_sim_m3s']:.1f}\,\mathrm{{m}}^3/\mathrm{{s}}$)")
    ax_a.plot(t_hr, q_obs, "ko--", lw=1.6, ms=4.2, markevery=1,
              label=rf"FOEN 2219 Benchmark ($Q_p={foen['peak_obs_m3s']:.1f}\,\mathrm{{m}}^3/\mathrm{{s}}$)")

    ax_a.set_xlim(6, 36)
    ax_a.set_ylim(0, 152)
    ax_a.set_xlabel("Event Elapsed Time (hours from 2018-07-27 18:00 UTC)", fontsize=10, fontweight="bold")
    ax_a.set_ylabel("Discharge $Q$ (m$^3$/s)", fontsize=10, fontweight="bold")
    ax_a.set_title("(a) Lake Faverges Outburst Hydrograph at Lenk (14.5 km / FOEN 2219)",
                   fontsize=10.5, fontweight="bold", pad=8)
    ax_a.grid(True, ls=":", alpha=0.65)
    ax_a.legend(loc="upper left", fontsize=8.0, frameon=True, facecolor="white", edgecolor="#cbd5e1")

    lk_035 = msweep["cases"][0]["foen_2219_lenk_14_5km"]
    lk_060 = msweep["cases"][2]["foen_2219_lenk_14_5km"]
    stats_text = (
        f"Released Vol: $V = {v_mcm:.2f}$ MCM\n"
        f"NSE = {foen['nse']:.4f}, KGE = {foen['kge']:.4f}\n"
        f"RMSE = {foen['rmse_m3s']:.2f} m$^3$/s, $\\Delta t_{{\\mathrm{{arr}}}}$ = {foen['arrival_time_error_min']:.1f} min\n"
        f"Burst ($n \\in [0.035, 0.060]$):\n"
        f"  $t_{{\\mathrm{{arr}}}} = {lk_035['arrival_time_min']:.1f}$–${lk_060['arrival_time_min']:.1f}$ min\n"
        f"  $Q_p = {lk_060['peak_discharge_m3s']:.1f}$–${lk_035['peak_discharge_m3s']:.1f}$ m$^3$/s"
    )
    ax_a.text(
        0.98, 0.72, stats_text, transform=ax_a.transAxes, ha="right", va="top", fontsize=7.9,
        bbox=dict(boxstyle="round,pad=0.33", facecolor="#f8fafc", edgecolor="#94a3b8", lw=0.9)
    )

    # Panel (b): Top Right — Sobol Global Sensitivity
    ax_b1 = fig.add_subplot(gs[0, 1])
    sobol_items = [
        ("Expansion ($dA/dt$)", sobol["expansion_rate_dA_dt"]["first_order_S_i"]),
        ("Dam Slope ($\\alpha_{\\mathrm{dam}}$)", sobol["retention_slope_alpha_dam"]["first_order_S_i"]),
        ("Proximity ($1/D$)", sobol["settlement_proximity_inv_D"]["first_order_S_i"]),
        ("Volume ($V_{\\mathrm{lake}}$)", sobol["impounded_volume_V_lake"]["first_order_S_i"]),
    ]
    labels_s = [x[0] for x in sobol_items][::-1]
    vals_s = [x[1] for x in sobol_items][::-1]
    colors_s = ["#64748b", "#0ea5e9", "#f59e0b", "#ef4444"]
    bars1 = ax_b1.barh(labels_s, vals_s, color=colors_s, height=0.58, edgecolor="#1e293b", linewidth=0.6)
    ax_b1.set_xlim(0, 0.45)
    ax_b1.set_xlabel("Sobol Sensitivity Index ($S_i = S_{Ti}$)", fontsize=9.2, fontweight="bold")
    ax_b1.set_title("(b) Sobol Variance Sensitivity ($N=16{,}384$)", fontsize=10.5, fontweight="bold", pad=8)
    ax_b1.grid(True, axis="x", ls=":", alpha=0.65)
    ax_b1.tick_params(axis="y", labelsize=8.8)
    for bar, val in zip(bars1, vals_s):
        ax_b1.text(val + 0.008, bar.get_y() + bar.get_height() / 2, f"{val:.4f}",
                   va="center", ha="left", fontsize=8.6, fontweight="bold", color="#0f172a")

    # Panel (c): Bottom Right — 4-Lake R_GLOF Risk Scores
    ax_b2 = fig.add_subplot(gs[1, 1])
    short_names = {
        "lake-faverges": "Lake Faverges",
        "gornersee": "Gornersee",
        "lac-du-gietro": "Lac du Giétro",
        "marjelensee": "Märjelensee",
    }
    tier_colors = {"CRITICAL": "#ef4444", "ELEVATED": "#f59e0b", "STABLE": "#10b981"}
    lakes_sorted = sorted(lakes, key=lambda x: x["hazard_score"])
    l_names = [short_names.get(lk["id"], lk["name"]) for lk in lakes_sorted]
    l_scores = [lk["hazard_score"] for lk in lakes_sorted]
    l_cols = [tier_colors.get(lk["danger_tier"], "#64748b") for lk in lakes_sorted]
    l_tiers = [lk["danger_tier"] for lk in lakes_sorted]

    bars2 = ax_b2.barh(l_names, l_scores, color=l_cols, height=0.58, edgecolor="#1e293b", linewidth=0.6)
    ax_b2.axvline(80.0, color="#b91c1c", ls="--", lw=1.0, alpha=0.85)
    ax_b2.axvline(60.0, color="#d97706", ls="--", lw=1.0, alpha=0.85)
    ax_b2.set_xlim(0, 118)
    ax_b2.set_xlabel("Composite Hazard Score $R_{\\mathrm{GLOF}}$ (0–100)", fontsize=9.2, fontweight="bold")
    ax_b2.set_title("(c) Alpine Basin Hazard Ranking ($R_{\\mathrm{GLOF}}$)", fontsize=10.5, fontweight="bold", pad=8)
    ax_b2.grid(True, axis="x", ls=":", alpha=0.65)
    ax_b2.tick_params(axis="y", labelsize=8.8)
    for bar, sc, tr in zip(bars2, l_scores, l_tiers):
        ax_b2.text(sc + 1.4, bar.get_y() + bar.get_height() / 2, f"{sc:.1f} ({tr})",
                   va="center", ha="left", fontsize=8.2, fontweight="bold", color="#0f172a")

    out_path = OVERLEAF_DIR / "fig3_hydrograph_sensitivity.png"
    fig.savefig(out_path, dpi=300, bbox_inches="tight", facecolor="white")
    plt.close(fig)
    print(f"[+] Saved {out_path}")


def generate_fig4(res: dict):
    """
    Generates fig4_generalization_pareto.png (300 DPI):
    Panel (a): Zero-Shot Cross-Basin Generalization (IoU & Recall with 95% spatial-block bootstrap CIs)
               comparing Global Otsu, Split Otsu, Kittler-Illingworth MET (Global), Cross-Basin LOLO RF,
               Proposed ALPS-SENTINEL (Candidate D), and hatched In-Sample RF Upper Bound.
    Panel (b): Coupled Segmentation-Hydrodynamics Pareto Tradeoff across Delta_T in {0.0, 0.5, 1.0, 1.5, 2.0} dB.
    """
    adv = res["advanced_benchmarks"]
    boot = adv["spatial_block_bootstrap_95ci"]
    pareto = adv["delta_t_pareto_sweep"]

    methods = [
        ("global_otsu", "Global\nOtsu", adv["otsu_baselines"]["global_otsu"]),
        ("split_otsu", "Split\nOtsu", adv["otsu_baselines"]["split_otsu"]),
        ("met_global_met", "MET\n(Global)", adv["kittler_illingworth_met"]["global_met"]),
        ("lolo_rf_physics", "LOLO RF\n(Cross-Basin)", adv["random_forest_cross_basin_lolo"]["physics_vv_vh_slope_rslm"]["scenes"]),
        ("proposed_candidate_d", "ALPS-\nSENTINEL\n(Proposed)", adv["proposed_candidate_d"]),
        ("in_sample_rf", "In-Sample\nRF*\n(Upper)", adv["random_forest_in_sample_upper_bound"]),
    ]

    fig = plt.figure(figsize=(15.8, 6.5), dpi=300)
    gs = GridSpec(2, 2, width_ratios=[1.30, 1.0], height_ratios=[1.0, 1.0], wspace=0.28, hspace=0.25)

    x = np.arange(len(methods))
    width = 0.36

    panel_specs = [
        (gs[0, 0], "Faverges Pre", "(a1) Lake Faverges (2018-07-26): Zero-Shot vs. Supervised Upper Bound", False),
        (gs[1, 0], "Gornersee", "(a2) Gornersee (2018-08-15): Out-of-Basin Stress Test", True),
    ]

    for spec, scene_key, title_txt, show_xlabels in panel_specs:
        ax = fig.add_subplot(spec)

        ious, iou_lo, iou_hi = [], [], []
        recs, rec_lo, rec_hi = [], [], []
        for mkey, _, mdict in methods:
            m_pt = mdict[scene_key]
            ci = boot[scene_key][mkey]
            iou_v = float(m_pt["iou_jaccard"])
            rec_v = float(m_pt["recall"])
            ious.append(iou_v)
            recs.append(rec_v)
            iou_lo.append(max(0.0, iou_v - float(ci["iou"]["ci_95_low"])))
            iou_hi.append(max(0.0, float(ci["iou"]["ci_95_high"]) - iou_v))
            rec_lo.append(max(0.0, rec_v - float(ci["recall"]["ci_95_low"])))
            rec_hi.append(max(0.0, float(ci["recall"]["ci_95_high"]) - rec_v))

        # Plot unsupervised / zero-shot (0..4) solid; In-Sample RF (5) hatched
        bar_colors_iou = ["#64748b", "#94a3b8", "#0d9488", "#e11d48", "#1d4ed8", "#cbd5e1"]
        bar_colors_rec = ["#cbd5e1", "#e2e8f0", "#99f6e4", "#fda4af", "#f59e0b", "#f1f5f9"]

        for idx in range(len(methods)):
            is_upper = idx == len(methods) - 1
            hatch_pat = "///" if is_upper else None
            edge_col = "#334155" if is_upper else "#0f172a"
            lw = 1.1 if idx == 4 else 0.7

            ax.bar(
                x[idx] - width / 2, ious[idx], width,
                yerr=[[iou_lo[idx]], [iou_hi[idx]]],
                color=bar_colors_iou[idx], edgecolor=edge_col, linewidth=lw,
                hatch=hatch_pat, capsize=3.2, error_kw={"elinewidth": 1.1, "ecolor": "#0f172a"},
                zorder=3,
            )
            ax.bar(
                x[idx] + width / 2, recs[idx], width,
                yerr=[[rec_lo[idx]], [rec_hi[idx]]],
                color=bar_colors_rec[idx], edgecolor=edge_col, linewidth=lw,
                hatch=hatch_pat, capsize=3.2, error_kw={"elinewidth": 1.1, "ecolor": "#0f172a"},
                zorder=3,
            )

            # Crisp numeric labels above error bars
            y1_top = ious[idx] + iou_hi[idx] + 0.022
            y2_top = recs[idx] + rec_hi[idx] + 0.022
            ax.text(x[idx] - width / 2, y1_top, f"{ious[idx]:.2f}", ha="center", va="bottom",
                    fontsize=8.3, fontweight="bold" if idx == 4 else "normal", color="#0f172a")
            ax.text(x[idx] + width / 2, y2_top, f"{recs[idx]:.2f}", ha="center", va="bottom",
                    fontsize=8.3, fontweight="bold" if idx == 4 else "normal", color="#0f172a")

        # Vertical divider before In-Sample RF upper bound
        ax.axvline(4.5, color="#475569", ls="--", lw=1.1, zorder=2)

        ax.set_ylim(0.0, 1.30 if not show_xlabels else 1.14)
        ax.set_ylabel("Score (0–1)", fontsize=9.8, fontweight="bold")
        ax.set_title(title_txt, fontsize=10.5, fontweight="bold", pad=6)
        ax.grid(True, axis="y", ls=":", alpha=0.6, zorder=0)
        ax.set_xticks(x)
        if show_xlabels:
            ax.set_xticklabels([m[1] for m in methods], fontsize=8.4, fontweight="bold")
        else:
            ax.set_xticklabels([])
            ax.tick_params(axis="x", length=0)
            leg_handles = [
                patches.Patch(facecolor="#1d4ed8", edgecolor="#0f172a", label="IoU (Proposed / Baselines)"),
                patches.Patch(facecolor="#f59e0b", edgecolor="#0f172a", label="Recall (Proposed / Baselines)"),
                patches.Patch(facecolor="#cbd5e1", edgecolor="#334155", hatch="///", label="In-Sample RF* (2,500 Labels)"),
            ]
            ax.legend(handles=leg_handles, loc="upper left", fontsize=8.3, frameon=True,
                      facecolor="white", edgecolor="#cbd5e1", ncol=3)

    # Panel (b): Coupled Segmentation-Hydrodynamics Pareto Tradeoff across Delta_T
    ax_b = fig.add_subplot(gs[:, 1])
    dts = [r["delta_t_db"] for r in pareto]
    fav_rec = [r["faverges_pre"]["recall"] for r in pareto]
    gor_rec = [r["gornersee"]["recall"] for r in pareto]
    nse_vals = [r["faverges_pre"]["foen_2219_nse"] for r in pareto]
    kge_vals = [r["faverges_pre"]["foen_2219_kge"] for r in pareto]

    # Highlight operating point Delta_T = 1.5 dB
    ax_b.axvspan(1.42, 1.58, color="#fef3c7", alpha=0.85, zorder=1)
    ax_b.axvline(1.5, color="#b45309", ls="--", lw=1.4, zorder=2)

    l1, = ax_b.plot(dts, fav_rec, "o-", color="#1d4ed8", lw=2.3, ms=6.8, zorder=4,
                    label="Faverges Recall (Left Axis)")
    l2, = ax_b.plot(dts, gor_rec, "s-", color="#d97706", lw=2.3, ms=6.5, zorder=4,
                    label="Gornersee Recall (Left Axis)")

    ax_b.set_xlabel("Hysteresis Margin $\\Delta T$ (dB)", fontsize=10.2, fontweight="bold")
    ax_b.set_ylabel("SAR Open-Water Recall", fontsize=10.2, fontweight="bold", color="#0f172a")
    ax_b.set_xticks(dts)
    ax_b.set_xlim(-0.15, 2.18)
    ax_b.set_ylim(0.06, 0.88)
    ax_b.grid(True, ls=":", alpha=0.65, zorder=0)
    ax_b.tick_params(axis="both", labelsize=9.2)

    ax_b2 = ax_b.twinx()
    l3, = ax_b2.plot(dts, nse_vals, "^--", color="#059669", lw=2.2, ms=7.0, zorder=4,
                     label="FOEN 2219 NSE (Right Axis)")
    l4, = ax_b2.plot(dts, kge_vals, "D-.", color="#7c3aed", lw=2.1, ms=6.2, zorder=4,
                     label="FOEN 2219 KGE (Right Axis)")
    ax_b2.set_ylabel("FOEN 2219 Hydrodynamic Skill (NSE / KGE)", fontsize=10.2, fontweight="bold", color="#065f46")
    ax_b2.set_ylim(0.32, 1.15)
    ax_b2.tick_params(axis="y", labelsize=9.2)

    # Operating point callout cleanly placed in empty bottom-left space below gor_rec
    op_row = next(r for r in pareto if abs(r["delta_t_db"] - 1.5) < 1e-6)
    op_fp = op_row["faverges_pre"]
    op_gr = op_row["gornersee"]
    callout = (
        f"Operating Point ($\\Delta T = 1.5$ dB)\n"
        f"• Faverges Rec = {op_fp['recall']:.3f}, IoU = {op_fp['iou']:.3f}\n"
        f"• Gornersee Rec = {op_gr['recall']:.3f}, IoU = {op_gr['iou']:.3f}\n"
        f"• FOEN NSE = {op_fp['foen_2219_nse']:.4f}, KGE = {op_fp['foen_2219_kge']:.4f}\n"
        f"• $V = {op_fp['volume_mcm']:.2f}$ MCM ($Q_p = {op_fp['foen_2219_q_sim_m3s']:.1f}$ m$^3$/s)"
    )
    ax_b.text(
        0.03, 0.03, callout, transform=ax_b.transAxes, ha="left", va="bottom", fontsize=8.2,
        bbox=dict(boxstyle="round,pad=0.35", facecolor="#fffbeb", edgecolor="#b45309", lw=1.0),
        zorder=6,
    )

    # Secondary warning annotation at Delta_T = 2.0 dB in clean bottom-right region
    p20 = pareto[-1]["faverges_pre"]
    ax_b2.annotate(
        f"Wet-snow spillover\n(NSE={p20['foen_2219_nse']:.2f}, KGE={p20['foen_2219_kge']:.2f})",
        xy=(2.0, p20["foen_2219_kge"]), xytext=(1.60, 0.36),
        ha="center", va="bottom", fontsize=8.0, color="#6d28d9", fontweight="bold",
        arrowprops=dict(arrowstyle="->", color="#6d28d9", lw=1.1),
        bbox=dict(boxstyle="round,pad=0.22", facecolor="white", edgecolor="#c4b5fd", lw=0.8),
        zorder=6,
    )

    lines_all = [l1, l2, l3, l4]
    labels_all = [ln.get_label() for ln in lines_all]
    ax_b.legend(lines_all, labels_all, loc="upper right", ncol=2, fontsize=8.0, frameon=True,
                facecolor="white", edgecolor="#cbd5e1")
    ax_b.set_title("(b) Coupled Segmentation–Hydrodynamics Pareto Tradeoff ($\\Delta T$)",
                   fontsize=10.5, fontweight="bold", pad=8)

    out_path = OVERLEAF_DIR / "fig4_generalization_pareto.png"
    fig.savefig(out_path, dpi=300, bbox_inches="tight", facecolor="white")
    plt.close(fig)
    print(f"[+] Saved {out_path}")


def main():
    with open(RESEARCH_DIR / "experimental_results.json", "r", encoding="utf-8") as f:
        res = json.load(f)
    generate_flowchart(res)
    generate_fig2(res)
    generate_fig3(res)
    generate_fig4(res)


if __name__ == "__main__":
    main()
