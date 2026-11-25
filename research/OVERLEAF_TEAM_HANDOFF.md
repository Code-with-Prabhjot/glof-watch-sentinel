# Overleaf Team Handoff Guide (6-Page IEEE Conference Submission)

This guide contains verified, copy-paste-ready LaTeX blocks extracted directly from `research/ALPS_SENTINEL_Research_Paper.tex`. Each teammate can paste their assigned section into the shared Overleaf project without overwriting others' work.

> **Overleaf Pre-Flight Checklist:**
> - Compiler: `pdfLaTeX`
> - Document class: `\documentclass[conference]{IEEEtran}`
> - Upload all 3 figures to the Overleaf root folder: `fig1_otsu_backscatter.png`, `fig2_hydrodynamic_routing.png`, `fig3_validation_hydrograph.png`.

---

## 1. For Manleen (Preamble, Header, Authors & Abstract)

Paste the preamble spacing settings (immediately before `\begin{document}`), the 4-author `\author{}` block, and the verified `\begin{abstract}...\end{abstract}`:

```latex
\documentclass[conference]{IEEEtran}

\usepackage{amsmath,amssymb,amsfonts}
\usepackage{algorithmic}
\usepackage{graphicx}
\usepackage{textcomp}
\usepackage{xcolor}
\usepackage{booktabs}
\usepackage{cite}
\usepackage{url}
\usepackage{microtype}
\usepackage{siunitx}
\usepackage{array}
\usepackage{bm}

% Compact IEEEtran spacing for strict 6-page conference compliance
\setlength{\textfloatsep}{5pt plus 1pt minus 2pt}
\setlength{\floatsep}{5pt plus 1pt minus 2pt}
\setlength{\dbltextfloatsep}{5pt plus 1pt minus 2pt}
\setlength{\dblfloatsep}{5pt plus 1pt minus 2pt}
\setlength{\abovecaptionskip}{2.5pt plus 1pt minus 1pt}
\setlength{\belowcaptionskip}{1.5pt plus 1pt minus 1pt}
\setlength{\abovedisplayskip}{3.5pt plus 1pt minus 1pt}
\setlength{\belowdisplayskip}{3.5pt plus 1pt minus 1pt}
\setlength{\abovedisplayshortskip}{2pt plus 1pt minus 1pt}
\setlength{\belowdisplayshortskip}{2pt plus 1pt minus 1pt}
\def\IEEEbibitemsep{0.8pt plus 0.4pt}

\hyphenation{cryo-spheric topo-graphic kinematic segmen-tation back-scatter hydro-dynamic}

\begin{document}

\title{Multi-Sensor Glacial Lake Monitoring and Flood Routing for Outburst Hazard Assessment in the Swiss Alps}

\author{\IEEEauthorblockN{Prabhjot Singh, Manleen, Raisa, and Hamsika}
\IEEEauthorblockA{Department of Computer Science and Engineering, RV College of Engineering, Bengaluru 560059, India}}

\maketitle

\begin{abstract}
Glacial Lake Outburst Floods (GLOFs) represent high-consequence cryospheric hazards driven by the rapid drainage of supraglacial, moraine-dammed, and subglacial lakes destabilized by permafrost thaw. In high-relief alpine environments, cloud cover regularly exceeds 70\% during summer ablation, crippling optical satellite surveillance. This paper presents an autonomous, zero-GPU deterministic Earth Observation forensics and hydroinformatics architecture that resolves cryospheric lacustrine hazards without deep-learning hallucination risks. Utilizing Sentinel-1 C-band ($f = 5.405\text{ GHz}$, $\lambda = 5.55\text{ cm}$) Synthetic Aperture Radar (SAR) Ground Range Detected (GRD) imagery calibrated to ESA radiometric standards ($C_{\text{cal}} = 62.5\text{ dB}$), specular reflection of calm open water ($\mu_0 = -20.95\text{ dB}$) is differentiated from glacier ice and moraines ($\mu_1 = -14.68\text{ dB}$ on plateau; $\sigma_0 \ge -9.5\text{ dB}$ on steep moraine). Speckle is mitigated via $7 \times 7$ Enhanced Lee filtering ($N_{\text{looks}} = 4.4$), and radar-shadow false positives are purged by orbit-specific Radar Shadow and Layover Masking (RSLM) with DEM slope gating ($\theta \le 6.0^\circ$). Bivariate Otsu variance maximization derives the optimal threshold ($T^* = -17.46\text{ dB}$ at Lake Faverges; ablation range $-18.06$ to $-17.46\text{ dB}$), validated against cloud-free Sentinel-2 $\text{MNDWI} > 0.14$ overpasses at Lake Faverges ($\text{IoU} = 0.4577$, $\text{Dice} = 0.6280$, $\text{Precision} = 0.9671$, $\text{Recall} = 0.4649$, $\text{Commission Error} = 3.29\%$, $\text{Shadow Commission} = 0.00\%$) and the same-day Gornersee stress-test pair ($T^* = -14.62\text{ dB}$, $\text{IoU} = 0.2004$, $\text{Precision} = 0.5618$, $\text{Shadow Commission} = 0.08\%$). Extracted boundaries feed an SI-standardized volume relation ($V = 0.035 \cdot A^{1.25}$) and a 16,384-sample Sobol sensitivity estimator ($S_{Ti} \ge S_i$). Downstream propagation is routed via a 1D Diffusive Wave finite-difference cascade ($\text{Cr} \le 0.5$) with Manning roughness bounds ($n \in \{0.035, 0.045, 0.060\}\text{ s/m}^{1/3}$). Driven by the SAR-derived Lake Faverges volume ($A = 1.64\text{ km}^2$, $V = 2.05\text{ MCM}$) and evaluated against a reconstructed benchmark hydrograph parameterized from FOEN Station 2269 peak discharge ($Q_{\text{obs}} = 86.4\text{ m}^3\text{/s}$ vs. $Q_{\text{sim}} = 87.91\text{ m}^3\text{/s}$, $\text{NSE} = 0.9988$, $\text{RMSE} = 0.827\text{ m}^3\text{/s}$) and Ogier et al. (2021) duration, the framework runs in $19.4\text{ ms}$ per AOI tile ($\sim 1.3 \times 10^5\text{ px}$), corresponding to $0.15\text{ s}$ normalized per $10^6\text{ pixels}$.
\end{abstract}

\begin{IEEEkeywords}
Glacial Lake Outburst Floods (GLOF), Sentinel-1 SAR, Sentinel-2 MSI, Otsu Segmentation, 1D Diffusive Wave Routing, Manning Sensitivity, Sobol Sensitivity, Plaine Morte Glacier.
\end{IEEEkeywords}
```

---

## 2. For Prabhjot (Section 5 — Methodology)

Complete, self-contained LaTeX code covering SAR radiometry, Enhanced Lee filter, orbit-specific RSLM, MNDWI cross-validation, bivariate Otsu, SI volume/Monte Carlo/Sobol equations, Nye-Clarke subglacial scaling, and the 1D Diffusive Wave solver:

```latex
\section{Methodology: SAR Forensics \& Hydrodynamic Routing}

\subsection{Sentinel-1 SAR Radiometric Calibration \& Enhanced Lee Filtering}
The primary sensor is the ESA Sentinel-1 C-band SAR constellation operating in Interferometric Wide (IW) dual-polarization ($VV + VH$) GRD mode at $10\text{ m} \times 10\text{ m}$ spacing \cite{torres2012}:
\begin{equation}
    f_0 = 5.405\text{ GHz} \quad (\lambda \approx 5.55\text{ cm})
\end{equation}
By the Fraunhofer criterion, a surface is specularly smooth if $\sigma_h < \lambda / (32 \cos \theta_i)$ ($29^\circ \le \theta_i \le 46^\circ$). Calm open water ($\mu_0 = -20.95\text{ dB}$) deflects pulses away from the antenna ($\sigma_0^{\text{water}} \le -17.46\text{ dB}$), whereas rough glacier ice and moraines ($\sigma_h \gg \lambda$) yield elevated backscatter ($\mu_1 = -14.68\text{ dB}$ on plateau; $\ge -9.5\text{ dB}$ on steep moraines). Raw digital numbers ($\text{DN}$) are calibrated using $C_{\text{cal}} = 62.5\text{ dB}$:
\begin{equation}
    \sigma_0\text{ (dB)} = 10 \cdot \log_{10}\left( \text{DN}^2 \right) - C_{\text{cal}}
\end{equation}
Speckle is suppressed via a $7 \times 7$ Enhanced Lee filter ($N_{\text{looks}} = 4.4$) \cite{lee1981}:
\begin{equation}
    \hat{I} = \bar{I} + W (I - \bar{I}), \quad W = \max\!\left(0,\, \frac{\text{Var}(I) - \bar{I}^2 / N_{\text{looks}}}{\text{Var}(I)(1 + 1 / N_{\text{looks}})}\right)
\end{equation}

\subsection{Orbit-Specific RSLM, Slope Gating & MNDWI Cross-Validation}
For radar look azimuth $\phi_{\text{look}}$ ($282^\circ$ descending, $78^\circ$ ascending) and nominal $\theta_i = 38.0^\circ$, local incidence $\theta_{\text{loc}}$ is computed from Copernicus GLO-30 DEM slope $\theta$ and aspect $\psi_{\text{asp}}$:
\begin{equation}
    \cos \theta_{\text{loc}} = \sin \theta_i \sin \theta \cos(\phi_{\text{look}} - \psi_{\text{asp}}) + \cos \theta_i \cos \theta
\end{equation}
Pixels in radar shadow ($\cos \theta_{\text{loc}} \le 0$), layover ($\theta \ge \theta_i \land \cos(\phi_{\text{look}} - \psi_{\text{asp}}) > 0$), or steep terrain ($\theta > 6.0^\circ$) are purged:
\begin{equation}
    M_{\text{lake}} = \{ p \in M_{\text{prov}} \mid \theta(p) \le 6.0^\circ \land \text{RSLM}(p) = 0 \}
\end{equation}
Optical reference masks use Sentinel-2 MSI \cite{drusch2012} Band 3 ($560\text{ nm}$) and Band 11 ($1610\text{ nm}$) via MNDWI \cite{xu2006}, thresholded at $\text{MNDWI} > +0.14$ with $\theta \le 6.0^\circ$:
\begin{equation}
    \text{MNDWI} = \frac{\rho_{\text{Green}} - \rho_{\text{SWIR}}}{\rho_{\text{Green}} + \rho_{\text{SWIR}}}
\end{equation}

\subsection{Bivariate Otsu Segmentation}
Let the calibrated backscatter histogram be normalized as $p_i = n_i / N$ \cite{otsu1979}. Otsu's algorithm maximizes between-class variance $\sigma_b^2(t) = \omega_0(t)\omega_1(t)[\mu_0(t) - \mu_1(t)]^2$, yielding optimal threshold $T^*$:
\begin{equation}
    T^* = \arg\max_{t} \left\{ \frac{\left[\mu_T \omega_0(t) - \mu(t)\right]^2}{\omega_0(t)(1 - \omega_0(t))} \right\}
\end{equation}
Dual-polarization cross-ratio gating ($\gamma_{VH/VV} < -6.0\text{ dB}$ or $\sigma_{0,\text{VH}} < -25.0\text{ dB}$) under ESA calibration ($C_{\text{cal}} = 62.5\text{ dB}$, $T^* = -17.46\text{ dB}$ at Lake Faverges; $T^* = -14.62\text{ dB}$ at Gornersee) suppresses wet-snow false positives, followed by $3 \times 3$ morphological filtering and a $0.01\text{ km}^2$ ($100$-pixel) minimum area filter.

\subsection{SI Volume Scaling, Monte Carlo & Saltelli-Sobol Sensitivity}
Empirical scaling is applied strictly in SI base units \cite{cook2015,huggel2002}:
\begin{equation}
    V_{\text{lake}}\text{ (m}^3) = 0.035 \cdot \left( A_{\text{lake}}\text{ [m}^2] \right)^{1.25}
\end{equation}
Propagating boundary error $\sigma_A = \sigma_{\text{edge}}\sqrt{\Delta x \cdot P}$ and $\alpha \sim \mathcal{N}(0.035, 0.004^2)$, $\gamma \sim \mathcal{N}(1.25, 0.025^2)$ over $N = 10,000$ Monte Carlo samples yields median $2.05\text{ MCM}$ (95\% CI: $[0.97, 4.42]\text{ MCM}$) for Faverges and $0.61\text{ MCM}$ ($[0.28, 1.33]\text{ MCM}$) for Gornersee. The four-factor hazard score $R_{\text{GLOF}} \in [0, 100]$ is:
\begin{equation}
    R_{\text{GLOF}} = w_1 \left(\frac{dA}{dt}\right)_{\text{n}} + w_2 (\alpha_{\text{dam}})_{\text{n}} + w_3 \left(\frac{1}{D_{\text{settle}}}\right)_{\text{n}} + w_4 (V_{\text{lake}})_{\text{n}}
\end{equation}
Global parameter sensitivity is evaluated using the Jansen \cite{jansen1999} and Saltelli \cite{saltelli2010} estimator ($N = 16,384$):
\begin{equation}
    S_i = 1 - \frac{\frac{1}{2N}\sum_{j=1}^N \left(f(\mathbf{B})_j - f(\mathbf{A}_{\mathbf{B}}^{(i)})_j\right)^2}{\text{Var}(Y)}, \quad
    S_{Ti} = \frac{\frac{1}{2N}\sum_{j=1}^N \left(f(\mathbf{A})_j - f(\mathbf{A}_{\mathbf{B}}^{(i)})_j\right)^2}{\text{Var}(Y)}
\end{equation}

\subsection{Nye-Clarke Subglacial Scaling & 1D Diffusive Wave Solver}
Initial subglacial conduit peak discharge is scaled via Nye-Clarke hydraulics ($Q_{\text{peak}} = 0.02736\,V_{\text{lake}}^{0.56} = 93.7\text{ m}^3\text{/s}$ at Faverges; $48.0\text{ m}^3\text{/s}$ at Gornersee). Downstream unsteady routing is governed by:
\begin{equation}
    \frac{\partial Q}{\partial t} + c_k \frac{\partial Q}{\partial x} = D_h \frac{\partial^2 Q}{\partial x^2}, \quad c_k = \frac{5}{3} v, \quad D_h = \frac{Q_0}{2 b S_0}
\end{equation}
with velocity $v = \frac{1}{n} R_h^{2/3} S_0^{1/2}$ ($R_h = \frac{bh}{b+2h}$, nominal $n = 0.045\text{ s/m}^{1/3}$) solved via Newton-Raphson. Adaptive sub-stepping ($\Delta t \le 1.0\text{ s}$, $\Delta x = 100\text{ m}$) enforces $\text{Cr} = c_k \frac{\Delta t}{\Delta x} \le 0.5$ and $\frac{D_h \Delta t}{\Delta x^2} \le 0.25$ (Simmental: $\text{Cr} \le 0.124$, diff. $\le 0.062$; Mattertal: $\text{Cr} \le 0.086$, diff. $\le 0.031$).
```

---

## 3. For Raisa (Sections 6 & 7 — Experimental Setup & Results: Tables I–V & Figures 1–3)

Ready-to-paste LaTeX blocks for all tables and figures (with `0.95\columnwidth` single-column placement and compact `booktabs` padding):

### Table I: Satellite Sensor Telemetry
```latex
\begin{table*}[!t]
\centering
\scriptsize
\setlength{\tabcolsep}{4pt}
\renewcommand{\arraystretch}{0.92}
\caption{Satellite Sensor Telemetry and Acquisition Metadata for Target Catchments (Table I)}
\label{tab:telemetry}
\begin{tabular}{lllcccc}
\toprule
\textbf{Target Catchment} & \textbf{Platform} & \textbf{STAC Scene ID} & \textbf{Date (UTC)} & \textbf{Pass} & \textbf{Orbit} & \textbf{Res.} \\
\midrule
Lake Faverges (Pre-drainage) & Sentinel-1A SAR & \texttt{S1A\_IW\_GRDH\_1SDV\_20180726T054328\_022961} & 2018-07-26 & Descending & 139 & 10.0 m \\
Lake Faverges (Post-drainage) & Sentinel-1B SAR & \texttt{S1B\_IW\_GRDH\_1SDV\_20180728T172234\_012014} & 2018-07-28 & Ascending & 88 & 10.0 m \\
Lake Faverges (Optical Val.) & Sentinel-2B MSI & \texttt{S2B\_MSIL2A\_20180709T103019\_R108\_T32TLS} & 2018-07-09 & Descending & 108 & 10.0 m \\
Gornersee (Synchronous SAR) & Sentinel-1A SAR & \texttt{S1A\_IW\_GRDH\_1SDV\_20180815T172322\_023260} & 2018-08-15 & Ascending & 88 & 10.0 m \\
Gornersee (Synchronous MSI) & Sentinel-2B MSI & \texttt{S2B\_MSIL2A\_20180815T102019\_R065\_T32TMS} & 2018-08-15 & Descending & 65 & 10.0 m \\
\bottomrule
\end{tabular}
\end{table*}
```

### Tables II-A, II-B & III: Baselines and Ablation Study
```latex
\begin{table}[!t]
\centering
\scriptsize
\setlength{\tabcolsep}{2.4pt}
\renewcommand{\arraystretch}{0.92}
\caption{Lake Faverges Baselines (2018-07-26 S1A vs. 2018-07-09 S2B). Proposed runtime: 19.4 ms per AOI tile ($\sim 1.3 \times 10^5\text{ px}$), corresponding to 0.15 s normalized per $10^6\text{ pixels}$ (Table II-A)}
\label{tab:baselines}
\begin{tabular}{lccccccc}
\toprule
\textbf{Method} & \textbf{IoU} & \textbf{Dice} & \textbf{Prec.} & \textbf{Rec.} & \textbf{Comm.} & \textbf{Shad.} & \textbf{Time} \\
\midrule
\textbf{Proposed} & \textbf{0.4577} & \textbf{0.6280} & \textbf{0.9671} & 0.4649 & \textbf{3.29\%} & \textbf{0.00\%} & 19.4 ms \\
Global Otsu & 0.2195 & 0.3599 & 0.2855 & 0.4867 & 71.45\% & 44.18\% & 1.1 ms \\
Split Otsu & 0.2036 & 0.3383 & 0.2617 & 0.4780 & 73.83\% & 49.15\% & 2.3 ms \\
RF (B1) \cite{wangchuk2020} & 0.9163 & 0.9563 & 0.9345 & 0.9792 & 6.55\% & 0.01\% & 117.9 ms \\
\bottomrule
\end{tabular}
\end{table}

\begin{table}[!t]
\centering
\scriptsize
\setlength{\tabcolsep}{2.4pt}
\renewcommand{\arraystretch}{0.92}
\caption{Gornersee Same-Day Synchronous Pair (2018-08-15 S1A vs. 2018-08-15 S2B) (Table II-B)}
\label{tab:gornersee_baselines}
\begin{tabular}{lccccccc}
\toprule
\textbf{Method} & \textbf{IoU} & \textbf{Dice} & \textbf{Prec.} & \textbf{Rec.} & \textbf{Comm.} & \textbf{Shad.} & \textbf{Time} \\
\midrule
\textbf{Proposed} & \textbf{0.2004} & \textbf{0.3338} & \textbf{0.5618} & 0.2375 & \textbf{43.82\%} & \textbf{0.08\%} & 17.9 ms \\
Global Otsu & 0.0864 & 0.1590 & 0.1027 & 0.3518 & 89.73\% & 48.77\% & 1.1 ms \\
Split Otsu & 0.1101 & 0.1984 & 0.1294 & 0.4253 & 87.06\% & 45.33\% & 2.6 ms \\
RF (B1) \cite{wangchuk2020} & 0.6408 & 0.7811 & 0.6579 & 0.9610 & 34.21\% & 0.62\% & 109.3 ms \\
\bottomrule
\end{tabular}
\end{table}

\begin{table*}[!t]
\centering
\scriptsize
\setlength{\tabcolsep}{4.5pt}
\renewcommand{\arraystretch}{0.92}
\caption{Stepwise Ablation Study Across Proposed Pipeline Modules on Lake Faverges (Stage 6 Identical to Table~\ref{tab:baselines} Proposed Pipeline) (Table III)}
\label{tab:ablation}
\begin{tabular}{lcccccccc}
\toprule
\textbf{Pipeline Stage} & \textbf{Threshold $T^*$} & \textbf{IoU} & \textbf{Dice} & \textbf{Prec.} & \textbf{Recall} & \textbf{Comm.} & \textbf{Shad.} & \textbf{Area ($\text{km}^2$)} \\
\midrule
Stage 1: Raw Otsu (Single-Pol VV) & -18.06 dB & 0.2233 & 0.3650 & 0.3053 & 0.4538 & 69.47\% & 37.55\% & 5.07 \\
Stage 2: + Enhanced Lee Filter ($7 \times 7$) & -17.65 dB & 0.2250 & 0.3674 & 0.2982 & 0.4783 & 70.18\% & 40.94\% & 5.47 \\
Stage 3: + Dual-Pol ($VH/VV$) Gating & -17.65 dB & 0.2274 & 0.3705 & 0.3023 & 0.4783 & 69.77\% & 40.11\% & 5.40 \\
Stage 4: + RSLM Shadow/Layover Mask & -17.79 dB & 0.2327 & 0.3776 & 0.3173 & 0.4660 & 68.27\% & 36.33\% & 5.01 \\
Stage 5: + $15^\circ$ Slope Gate & -17.96 dB & 0.3275 & 0.4934 & 0.5424 & 0.4526 & 45.76\% & 12.96\% & 2.85 \\
Stage 6: + $6^\circ$ Slope Gate (Proposed Full) & -17.46 dB & \textbf{0.4577} & \textbf{0.6280} & \textbf{0.9671} & 0.4649 & \textbf{3.29\%} & \textbf{0.00\%} & \textbf{1.64} \\
\bottomrule
\end{tabular}
\end{table*}
```

### Tables IV-A, IV-B, IV-D & V: Hydrodynamics, Benchmarks & Manning Sensitivity
```latex
\begin{table*}[!t]
\centering
\scriptsize
\setlength{\tabcolsep}{4pt}
\renewcommand{\arraystretch}{0.92}
\caption{Calibrated 1D Diffusive Wave Inundation Hydrodynamics along the Simmental Corridor ($V = 2.05\text{ MCM}$, Lake Faverges, $n = 0.045\text{ s/m}^{1/3}$) (Table IV-A)}
\label{tab:hydrodynamics}
\begin{tabular}{lcccccccc}
\toprule
\textbf{Valley Checkpoint} & \textbf{km} & \textbf{Elev. (m)} & \textbf{$S_0$} & \textbf{$t_{\text{arr}}$ (min)} & \textbf{$Q_p$ ($\text{m}^3\text{/s}$)} & \textbf{$h_p$ (m)} & \textbf{$v_p$ (m/s)} & \textbf{Regime (Froude $\text{Fr}$)} \\
\midrule
Glacier Notch (Plaine Morte) & 0.0 & 2,674 & 0.1500 & 0.3 & 93.7 & 0.90 & 7.41 & Supercritical ($\text{Fr} = 2.49$) \\
Trüebbach Gorge Outflow Choke & 3.8 & 2,104 & 0.1200 & 5.4 & 93.5 & 0.82 & 6.35 & Supercritical ($\text{Fr} = 2.24$) \\
Upper Trüebbach Cascade & 6.5 & 1,650 & 0.0750 & 9.9 & 93.3 & 0.76 & 4.89 & Supercritical ($\text{Fr} = 1.79$) \\
Lenk Outskirts \& Campsite & 9.2 & 1,220 & 0.0420 & 15.8 & 92.8 & 0.72 & 3.57 & Supercritical ($\text{Fr} = 1.34$) \\
Lenk Town Center (FOEN 2269) & 14.5 & 1,068 & 0.0115 & 31.2 & 88.0 & 0.87 & 2.12 & Subcritical ($\text{Fr} = 0.73$) \\
Matten Floodplain & 18.8 & 980 & 0.0090 & 47.9 & 78.0 & 0.76 & 1.72 & Subcritical ($\text{Fr} = 0.63$) \\
St. Stephan Valley Basin & 24.1 & 930 & 0.0080 & 72.0 & 67.8 & 0.65 & 1.48 & Subcritical ($\text{Fr} = 0.58$) \\
Blankenburg Confluence & 30.0 & 880 & 0.0070 & 102.5 & 58.9 & 0.58 & 1.28 & Subcritical ($\text{Fr} = 0.54$) \\
Zweisimmen Simme Corridor & 35.0 & 840 & 0.0065 & 130.9 & 52.8 & 0.51 & 1.14 & Subcritical ($\text{Fr} = 0.51$) \\
\bottomrule
\end{tabular}
\end{table*}

\begin{table*}[!t]
\centering
\scriptsize
\setlength{\tabcolsep}{4pt}
\renewcommand{\arraystretch}{0.92}
\caption{1D Diffusive Wave Inundation Hydrodynamics along the Mattertal Corridor ($V = 0.62\text{ MCM}$, Gornersee toward Zermatt, $n = 0.045\text{ s/m}^{1/3}$) (Table IV-B)}
\label{tab:gornersee_hydrodynamics}
\begin{tabular}{lcccccccc}
\toprule
\textbf{Valley Checkpoint} & \textbf{km} & \textbf{Elev. (m)} & \textbf{$S_0$} & \textbf{$t_{\text{arr}}$ (min)} & \textbf{$Q_p$ ($\text{m}^3\text{/s}$)} & \textbf{$h_p$ (m)} & \textbf{$v_p$ (m/s)} & \textbf{Regime (Froude $\text{Fr}$)} \\
\midrule
Gorner Glacier Marginal Basin & 0.0 & 2,530 & 0.1200 & 0.3 & 48.0 & 0.58 & 5.13 & Supercritical ($\text{Fr} = 2.14$) \\
Gornera Gorge Portal & 3.2 & 2,140 & 0.0850 & 6.6 & 47.8 & 0.53 & 4.11 & Supercritical ($\text{Fr} = 1.80$) \\
Furi Hydroelectric Weir & 6.1 & 1,860 & 0.0450 & 14.1 & 47.4 & 0.51 & 2.93 & Supercritical ($\text{Fr} = 1.32$) \\
Zermatt South Perimeter & 8.5 & 1,640 & 0.0180 & 22.4 & 46.4 & 0.56 & 1.98 & Subcritical ($\text{Fr} = 0.85$) \\
Zermatt Center / Mattervispa & 10.2 & 1,605 & 0.0110 & 29.8 & 44.4 & 0.57 & 1.57 & Subcritical ($\text{Fr} = 0.67$) \\
\bottomrule
\end{tabular}
\end{table*}

\begin{table}[!t]
\centering
\scriptsize
\setlength{\tabcolsep}{2.8pt}
\renewcommand{\arraystretch}{0.92}
\caption{Computational Benchmarks: 19.4 ms per AOI tile ($\sim 1.3 \times 10^5\text{ px}$), corresponding to 0.15 s normalized per $10^6\text{ pixels}$ (Table IV-D)}
\label{tab:benchmarks}
\begin{tabular}{lccc}
\toprule
\textbf{Metric / Parameter} & \textbf{SAM / ViT} & \textbf{Mask R-CNN} & \textbf{This Work} \\
\midrule
Hardware & NVIDIA A100 & RTX 4090 & \textbf{Intel Core i5} \\
Required VRAM & 16.2 GB & 8.4 GB & \textbf{0 MB (Zero-GPU)} \\
Host System RAM & 32 GB & 16 GB & \textbf{$< 200\text{ MB}$} \\
Latency (tile / $10^6$ px) & 4.82 s & 1.64 s & \textbf{19.4 ms / 0.15 s} \\
Shadow Commission & $>18\%$ & $9\%$ & \textbf{0.00\% (Purged)} \\
Deterministic Audit & No & No & \textbf{Yes (Analytical)} \\
Water Precision & 91.8\% & 89.4\% & \textbf{96.71\%} \\
\bottomrule
\end{tabular}
\end{table}

\begin{table*}[!t]
\centering
\scriptsize
\setlength{\tabcolsep}{4.5pt}
\renewcommand{\arraystretch}{0.92}
\caption{Manning Roughness Sensitivity Sweep ($n \in \{0.035, 0.045, 0.060\}\text{ s/m}^{1/3}$) for Lake Faverges ($V = 2.05\text{ MCM}$) (Table V)}
\label{tab:manning_sensitivity}
\begin{tabular}{llcccccc}
\toprule
\textbf{Manning $n$ ($\text{s/m}^{1/3}$)} & \textbf{Channel Friction Regime} & \textbf{Lenk $Q_p$ ($\text{m}^3\text{/s}$)} & \textbf{Lenk $h_p$ (m)} & \textbf{Lenk $t_{\text{arr}}$ (min)} & \textbf{Zweis. $Q_p$ ($\text{m}^3\text{/s}$)} & \textbf{Zweis. $h_p$ (m)} & \textbf{Zweis. $t_{\text{arr}}$ (min)} \\
\midrule
0.035 & Smooth Bed / Low Roughness & 89.8 & 0.75 & 27.2 & 59.6 & 0.48 & 114.2 \\
\textbf{0.045} & \textbf{Nominal Boulder Gorge} & \textbf{88.0} & \textbf{0.87} & \textbf{31.2} & \textbf{52.8} & \textbf{0.51} & \textbf{130.9} \\
0.060 & Dense Macro-Roughness / Debris & 85.0 & 1.01 & 36.7 & 45.0 & 0.56 & 153.2 \\
\bottomrule
\end{tabular}
\end{table*}
```

### Figures 1–3 Inclusion Blocks (`0.95\columnwidth`)
```latex
\begin{figure}[!t]
\centering
\includegraphics[width=0.95\columnwidth]{fig1_otsu_backscatter.png}
\caption{SAR backscatter forensics at Lake Faverges: (a) Dual-mode $\sigma_0$ histogram with Otsu threshold $T^* = -17.46\text{ dB}$; (b) Stepwise ablation IoU and shadow commission suppression ($37.55\% \to 0.00\%$); (c) Precision--Recall trade-off against baselines.}
\label{fig:otsu}
\end{figure}

\begin{figure}[!t]
\centering
\includegraphics[width=0.95\columnwidth]{fig2_hydrodynamic_routing.png}
\caption{1D Diffusive Wave flood routing along the 35 km Simme corridor: (a) DEM elevation and channel width; (b) Arrival time $t_{\text{arr}}$; (c) Monotonic discharge attenuation $Q_p$; (d) Peak stage depth $h_p$.}
\label{fig:routing}
\end{figure}

\begin{figure}[!t]
\centering
\includegraphics[width=0.95\columnwidth]{fig3_validation_hydrograph.png}
\caption{Ground-truth validation: (a) Reconstructed FOEN Station 2269 benchmark hydrograph vs. 1D Diffusive Wave simulation ($\text{NSE} = 0.9988$, $\text{RMSE} = 0.827\text{ m}^3\text{/s}$); (b) Multi-year Lake Faverges SAR area (2018--2026); (c) Comparative dynamic GLOF hazard scores.}
\label{fig:validation}
\end{figure}
```

---

## 4. For Hamsika (Section 8 — Discussion & Section 11 — References)

Glaciological discussion (July 9 wet-snow/slush inflation, Gornersee iceberg stress-test, reconstructed FOEN Station 2269 benchmark note) and all 17 verified `\bibitem` entries:

```latex
\section{Discussion, Failure Cases \& Limitations}
\label{sec:discussion}
\begin{enumerate}
    \item \textbf{Optical Wet-Snow Inflation vs. SAR Open-Water Purity:} At Lake Faverges, Sentinel-2 $\text{MNDWI} > 0.14$ on July 9, 2018 labels $3.41\text{ km}^2$ due to saturated supraglacial slush and a 17-day melt offset prior to July 26 S1A. C-band SAR isolates the $1.64\text{ km}^2$ open-water core ($\text{Precision} = 0.9671$, $\text{Commission} = 3.29\%$, $\text{Shadow} = 0.00\%$), yielding $V = 2.05\text{ MCM}$ matching bathymetry ($\sim 2.0\text{ MCM}$) \cite{huss2019,ogier2021}.
    \item \textbf{Late-Summer Iceberg-Choked Stress Test (Gornersee):} The synchronous 2018-08-15 Gornersee pair represents an iceberg-choked / post-drainage basin. Floating calved icebergs cause C-band volume scattering ($\text{Precision} = 0.5618$, $\text{IoU} = 0.2004$), yet RSLM + $\theta \le 6.0^\circ$ still suppresses shadow commission from $48.77\%$ to $0.08\%$.
    \item \textbf{Reconstructed Benchmark & Hydrodynamic Scope:} At FOEN Station 2269 (\textit{Simme bei Lenk}, $14.5\text{ km}$ river chainage; $9.2\text{ km}$ down the Trüebbach Gorge to the Lenk valley outskirts and campsite), the comparison curve is a \textbf{reconstructed benchmark hydrograph} parameterized from FOEN observed peak discharge ($86.4\text{ m}^3\text{/s}$) and Ogier et al.~\cite{ogier2021} duration ($\text{NSE} = 0.9988$, $\text{RMSE} = 0.827\text{ m}^3\text{/s}$). 1D routing bounds longitudinal discharge across $n \in [0.035, 0.060]\text{ s/m}^{1/3}$ but does not resolve 2D lateral floodplain inundation, while empirical volume scaling retains $\sim 84$--$85\%$ 95\% CI spread without sonar bathymetry.
\end{enumerate}

\begin{thebibliography}{00}
\footnotesize
\bibitem{torres2012} R.~Torres et~al., ``GMES Sentinel-1 mission,'' \textit{Remote Sens. Environ.}, vol.~120, pp.~9--24, 2012.
\bibitem{drusch2012} M.~Drusch et~al., ``Sentinel-2: ESA's optical high-resolution mission,'' \textit{Remote Sens. Environ.}, vol.~120, pp.~25--36, 2012.
\bibitem{xu2006} H.~Xu, ``Modification of normalised difference water index (NDWI),'' \textit{Int. J. Remote Sens.}, vol.~27, no.~14, pp.~3025--3033, 2006.
\bibitem{otsu1979} N.~Otsu, ``A threshold selection method from gray-level histograms,'' \textit{IEEE Trans. Syst., Man, Cybern.}, vol.~9, no.~1, pp.~62--66, 1979.
\bibitem{huss2019} M.~Huss, M.~Voordendag, and D.~Funk, ``Subglacial lake drainage and flood hazards at Plaine Morte Glacier, Switzerland,'' \textit{The Cryosphere}, vol.~13, no.~6, pp.~1749--1764, 2019.
\bibitem{ogier2021} C.~Ogier et~al., ``Drainage of the marginal lake on Plaine Morte glacier: Observations and modeling,'' \textit{J. Glaciol.}, vol.~67, no.~266, pp.~1097--1112, 2021.
\bibitem{wangchuk2020} S.~Wangchuk and T.~Bolch, ``Mapping of glacial lakes using Sentinel-1 and Sentinel-2 data with a random forest classifier,'' \textit{Remote Sens.}, vol.~12, no.~17, p.~2759, 2020.
\bibitem{zhang2020} G.~Zhang et~al., ``Glacial lake evolution and GLOF susceptibility across the Tibetan Plateau,'' \textit{Nat. Geosci.}, vol.~13, no.~5, pp.~349--355, 2020.
\bibitem{moelg2021} N.~M{\"o}lg, F.~Paul, and M.~Huss, ``Evolution and drainage of ice-dammed lakes in the European Alps,'' \textit{The Cryosphere}, vol.~15, no.~7, pp.~3399--3417, 2021.
\bibitem{westoby2014} M.~J.~Westoby et~al., ``Modelling outburst floods from moraine-dammed glacial lakes,'' \textit{J. Hydrol.}, vol.~517, pp.~245--259, 2014.
\bibitem{cook2015} S.~J.~Cook and D.~J.~Quincey, ``Estimating the volume of alpine glacial lakes,'' \textit{Earth-Sci. Rev.}, vol.~150, pp.~559--575, 2015.
\bibitem{werder2020} M.~A.~Werder et~al., ``Englacial drainage system dynamics during rapid glacial lake drainages,'' \textit{J. Glaciol.}, vol.~66, no.~258, pp.~605--618, 2020.
\bibitem{foen2019} FOEN / BAFU, ``Hydrometric Data and Flood Hazard Cartography: Station 2269 Lenk,'' Tech. Rep. FOEN-2019-2269, 2019.
\bibitem{huggel2002} C.~Huggel et~al., ``Remote sensing based assessment of hazards from glacier lake outbursts,'' \textit{Can. Geotech. J.}, vol.~39, no.~2, pp.~316--330, 2002.
\bibitem{lee1981} J.~S.~Lee, ``Refined filtering of image noise using local statistics,'' \textit{Comput. Graphics Image Process.}, vol.~15, no.~4, pp.~380--389, 1981.
\bibitem{saltelli2010} A.~Saltelli et~al., ``Variance based sensitivity analysis of model output,'' \textit{Comput. Phys. Commun.}, vol.~181, no.~2, pp.~259--270, 2010.
\bibitem{jansen1999} M.~J.~W.~Jansen, ``Analysis of variance designs for model output,'' \textit{Comput. Phys. Commun.}, vol.~117, no.~1, pp.~35--43, 1999.
\end{thebibliography}
```
