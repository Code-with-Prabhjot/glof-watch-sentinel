import os
os.environ["GDAL_DISABLE_READDIR_ON_OPEN"] = "EMPTY_DIR"
os.environ["CPL_VSIL_CURL_ALLOWED_EXTENSIONS"] = ".tif,.tiff"
os.environ["GDAL_HTTP_TIMEOUT"] = "30"
os.environ["GDAL_HTTP_MAX_RETRY"] = "2"

import json
from pathlib import Path
import numpy as np
import rasterio
from rasterio.vrt import WarpedVRT
from rasterio.windows import from_bounds
from pyproj import Transformer
import pystac_client
import planetary_computer

DATA_DIR = Path(__file__).resolve().parent / "app" / "data"
RASTERS_DIR = DATA_DIR / "rasters"
RASTERS_DIR.mkdir(parents=True, exist_ok=True)

FAVERGES_LAKE_BBOX = [7.475, 46.365, 7.525, 46.395]
GORNERSEE_LAKE_BBOX = [7.745, 45.955, 7.795, 45.980]
TARGET_CRS = "EPSG:32632"

transformer = Transformer.from_crs("EPSG:4326", TARGET_CRS, always_xy=True)


def get_utm_bounds(wgs84_bbox):
    minx, miny = transformer.transform(wgs84_bbox[0], wgs84_bbox[1])
    maxx, maxy = transformer.transform(wgs84_bbox[2], wgs84_bbox[3])
    minx = np.floor(minx / 10.0) * 10.0
    miny = np.floor(miny / 10.0) * 10.0
    maxx = np.ceil(maxx / 10.0) * 10.0
    maxy = np.ceil(maxy / 10.0) * 10.0
    return minx, miny, maxx, maxy


def is_valid_file(path: Path) -> bool:
    if not path.exists():
        return False
    try:
        with rasterio.open(path) as src:
            d = src.read(1)
            return bool(d.size > 0 and np.max(d) > 1.0)
    except Exception:
        return False


def fetch_windowed_raster(src_url, out_path, utm_bounds):
    if is_valid_file(out_path):
        print(f"  [CACHE] {out_path.name} already valid. Skipping.")
        return True

    minx, miny, maxx, maxy = utm_bounds
    try:
        with rasterio.open(src_url) as src:
            with WarpedVRT(src, crs=TARGET_CRS) as vrt:
                win = from_bounds(minx, miny, maxx, maxy, transform=vrt.transform)
                data = vrt.read(1, window=win)
                win_transform = vrt.window_transform(win)

                profile = {
                    "driver": "GTiff",
                    "height": data.shape[0],
                    "width": data.shape[1],
                    "count": 1,
                    "dtype": "float32",
                    "crs": TARGET_CRS,
                    "transform": win_transform,
                    "compress": "lzw"
                }

                with rasterio.open(out_path, "w", **profile) as dst:
                    dst.write(data.astype("float32"), 1)

        print(f"  [+] Downloaded {out_path.name} ({data.shape[1]}x{data.shape[0]}, min={data.min():.1f}, max={data.max():.1f})")
        return True
    except Exception as e:
        print(f"  [!] Failed to download {out_path.name}: {e}")
        return False


def main():
    print("=== FAST BOUNDED RASTER ACQUISITION ===")
    catalog = pystac_client.Client.open(
        "https://planetarycomputer.microsoft.com/api/stac/v1",
        modifier=planetary_computer.sign_inplace
    )

    fav_utm = get_utm_bounds(FAVERGES_LAKE_BBOX)
    gor_utm = get_utm_bounds(GORNERSEE_LAKE_BBOX)

    # 1. Lake Faverges missing targets
    # Pre-drainage peak 2018-07-26 S1A
    s1a_predrainage = "S1A_IW_GRDH_1SDV_20180726T054328_20180726T054353_022961_027DE2"
    items_fav_pre = list(catalog.search(collections=["sentinel-1-grd"], ids=[s1a_predrainage]).items())
    if items_fav_pre:
        it_fav_pre = items_fav_pre[0]
        fetch_windowed_raster(it_fav_pre.assets["vv"].href, RASTERS_DIR / "faverges_s1_2018_predrainage_vv.tif", fav_utm)
        fetch_windowed_raster(it_fav_pre.assets["vh"].href, RASTERS_DIR / "faverges_s1_2018_predrainage_vh.tif", fav_utm)

    # Summer 2024 S1A vh
    s1a_2024 = "S1A_IW_GRDH_1SDV_20240811T054341_20240811T054406_055161_06B8F1"
    items_fav_2024 = list(catalog.search(collections=["sentinel-1-grd"], ids=[s1a_2024]).items())
    if items_fav_2024:
        it_fav_2024 = items_fav_2024[0]
        fetch_windowed_raster(it_fav_2024.assets["vh"].href, RASTERS_DIR / "faverges_s1_2024_summer_vh.tif", fav_utm)

    # 2. Gornersee 4 key S1 targets:
    gor_targets = [
        ("gornersee_s1_2018_summer", "S1A_IW_GRDH_1SDV_20180815T172322_20180815T172347_023260_028751"),
        ("gornersee_s1_2020_summer", "S1A_IW_GRDH_1SDV_20200815T053530_20200815T053555_033913_03EF0C"),
        ("gornersee_s1_2023_summer", "S1A_IW_GRDH_1SDV_20230812T053546_20230812T053611_049838_05FE67"),
        ("gornersee_s1_2025_summer", "S1C_IW_GRDH_1SDV_20250815T171428_20250815T171453_003686_0075E1"),
    ]

    for prefix, scene_id in gor_targets:
        vv_path = RASTERS_DIR / f"{prefix}_vv.tif"
        vh_path = RASTERS_DIR / f"{prefix}_vh.tif"
        if is_valid_file(vv_path) and is_valid_file(vh_path):
            print(f"  [CACHE] {prefix} already valid.")
            continue
        print(f"[*] Fetching Gornersee {prefix}: {scene_id}")
        items_g = list(catalog.search(collections=["sentinel-1-grd"], ids=[scene_id]).items())
        if items_g:
            it = items_g[0]
            fetch_windowed_raster(it.assets["vv"].href, vv_path, gor_utm)
            fetch_windowed_raster(it.assets["vh"].href, vh_path, gor_utm)

    # Build and update manifest.json
    manifest_path = RASTERS_DIR / "manifest.json"
    manifest = {
        "target_crs": TARGET_CRS,
        "dem": {
            "faverges_corridor": "rasters/faverges_dem_corridor.tif",
            "faverges_lake": "rasters/faverges_dem_lake.tif",
            "gornersee_corridor": "rasters/gornersee_dem_corridor.tif",
            "gornersee_lake": "rasters/gornersee_dem_lake.tif"
        },
        "faverges": {
            "s1_scenes": {
                "2018_predrainage": {"scene_id": s1a_predrainage, "date": "2018-07-26", "platform": "SENTINEL-1A", "orbit_state": "descending", "rel_orbit": 139, "vv": "rasters/faverges_s1_2018_predrainage_vv.tif", "vh": "rasters/faverges_s1_2018_predrainage_vh.tif"},
                "2018_postdrainage": {"scene_id": "S1B_IW_GRDH_1SDV_20180728T172234_20180728T172259_012014_0161E3", "date": "2018-07-28", "platform": "SENTINEL-1B", "orbit_state": "ascending", "rel_orbit": 88, "vv": "rasters/faverges_s1_2018_postdrainage_vv.tif", "vh": "rasters/faverges_s1_2018_postdrainage_vh.tif"},
                "2018_minimum": {"scene_id": "S1A_IW_GRDH_1SDV_20180803T172321_20180803T172346_023085_0281B1", "date": "2018-08-03", "platform": "SENTINEL-1A", "orbit_state": "ascending", "rel_orbit": 88, "vv": "rasters/faverges_s1_2018_minimum_vv.tif", "vh": "rasters/faverges_s1_2018_minimum_vh.tif"},
                "2020_summer": {"scene_id": "S1A_IW_GRDH_1SDV_20200816T172335_20200816T172400_033935_03EFD4", "date": "2020-08-16", "platform": "SENTINEL-1A", "orbit_state": "ascending", "rel_orbit": 88, "vv": "rasters/faverges_s1_2020_summer_vv.tif", "vh": "rasters/faverges_s1_2020_summer_vh.tif"},
                "2024_summer": {"scene_id": s1a_2024, "date": "2024-08-11", "platform": "SENTINEL-1A", "orbit_state": "descending", "rel_orbit": 139, "vv": "rasters/faverges_s1_2024_summer_vv.tif", "vh": "rasters/faverges_s1_2024_summer_vh.tif"}
            },
            "s2_scenes": {
                "2018_validation": {"scene_id": "S2B_MSIL2A_20180729T103019_R108_T32TLS_20201011T212821", "date": "2018-07-29", "cloud_cover_pct": 1.6, "b03": "rasters/faverges_s2_20180729_b03.tif", "b11": "rasters/faverges_s2_20180729_b11.tif"}
            }
        },
        "gornersee": {
            "s1_scenes": {
                "2018_summer": {"scene_id": "S1A_IW_GRDH_1SDV_20180815T172322_20180815T172347_023260_028751", "date": "2018-08-15", "platform": "SENTINEL-1A", "orbit_state": "ascending", "rel_orbit": 88, "vv": "rasters/gornersee_s1_2018_summer_vv.tif", "vh": "rasters/gornersee_s1_2018_summer_vh.tif"},
                "2020_summer": {"scene_id": "S1A_IW_GRDH_1SDV_20200815T053530_20200815T053555_033913_03EF0C", "date": "2020-08-15", "platform": "SENTINEL-1A", "orbit_state": "descending", "rel_orbit": 66, "vv": "rasters/gornersee_s1_2020_summer_vv.tif", "vh": "rasters/gornersee_s1_2020_summer_vh.tif"},
                "2023_summer": {"scene_id": "S1A_IW_GRDH_1SDV_20230812T053546_20230812T053611_049838_05FE67", "date": "2023-08-12", "platform": "SENTINEL-1A", "orbit_state": "descending", "rel_orbit": 66, "vv": "rasters/gornersee_s1_2023_summer_vv.tif", "vh": "rasters/gornersee_s1_2023_summer_vh.tif"},
                "2025_summer": {"scene_id": "S1C_IW_GRDH_1SDV_20250815T171428_20250815T171453_003686_0075E1", "date": "2025-08-15", "platform": "SENTINEL-1C", "orbit_state": "ascending", "rel_orbit": 15, "vv": "rasters/gornersee_s1_2025_summer_vv.tif", "vh": "rasters/gornersee_s1_2025_summer_vh.tif"}
            },
            "s2_scenes": {
                "2018_validation": {"scene_id": "S2B_MSIL2A_20180828T103019_R108_T32TMS_20201103T091358", "date": "2018-08-28", "cloud_cover_pct": 0.9, "b03": "rasters/gornersee_s2_20180828_b03.tif", "b11": "rasters/gornersee_s2_20180828_b11.tif"}
            }
        }
    }

    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    print(f"[OK] Done. Manifest written to {manifest_path}")

if __name__ == "__main__":
    main()
