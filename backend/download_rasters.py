"""
Download and Cache Real Geospatial Rasters for Lake Faverges & Gornersee
Queries Microsoft Planetary Computer STAC API with planetary_computer.sign_inplace
and fetches windowed GeoTIFFs using rasterio / WarpedVRT.
"""

import os
import json
from pathlib import Path
import numpy as np
import rasterio
from rasterio.vrt import WarpedVRT
from rasterio.windows import from_bounds
from rasterio.enums import Resampling
from pyproj import Transformer
import pystac_client
import planetary_computer

DATA_DIR = Path(__file__).resolve().parent / "app" / "data"
RASTERS_DIR = DATA_DIR / "rasters"
RASTERS_DIR.mkdir(parents=True, exist_ok=True)

# Study lake AOIs (WGS 84 [min_lon, min_lat, max_lon, max_lat])
FAVERGES_LAKE_BBOX = [7.475, 46.365, 7.525, 46.395]
FAVERGES_CORRIDOR_BBOX = [7.360, 46.360, 7.530, 46.560]

GORNERSEE_LAKE_BBOX = [7.745, 45.955, 7.795, 45.980]
GORNERSEE_CORRIDOR_BBOX = [7.720, 45.950, 7.800, 46.030]

TARGET_CRS = "EPSG:32632"  # WGS 84 / UTM zone 32N

transformer = Transformer.from_crs("EPSG:4326", TARGET_CRS, always_xy=True)


def get_utm_bounds(wgs84_bbox):
    minx, miny = transformer.transform(wgs84_bbox[0], wgs84_bbox[1])
    maxx, maxy = transformer.transform(wgs84_bbox[2], wgs84_bbox[3])
    # Snap to 10m grid
    minx = np.floor(minx / 10.0) * 10.0
    miny = np.floor(miny / 10.0) * 10.0
    maxx = np.ceil(maxx / 10.0) * 10.0
    maxy = np.ceil(maxy / 10.0) * 10.0
    return minx, miny, maxx, maxy


def download_windowed_raster(src_url, out_path, utm_bounds, resolution=10.0, resampling=Resampling.bilinear, dtype="float32"):
    """Downloads a windowed raster in UTM 32N and writes as GeoTIFF."""
    minx, miny, maxx, maxy = utm_bounds

    with rasterio.open(src_url) as src:
        with WarpedVRT(src, crs=TARGET_CRS, resampling=resampling) as vrt:
            win = from_bounds(minx, miny, maxx, maxy, transform=vrt.transform)
            data = vrt.read(1, window=win)
            win_transform = vrt.window_transform(win)

            profile = {
                "driver": "GTiff",
                "height": data.shape[0],
                "width": data.shape[1],
                "count": 1,
                "dtype": dtype,
                "crs": TARGET_CRS,
                "transform": win_transform,
                "compress": "lzw"
            }

            with rasterio.open(out_path, "w", **profile) as dst:
                dst.write(data.astype(dtype), 1)

    print(f"  [+] Saved {out_path.name} ({data.shape[1]}x{data.shape[0]}, res={resolution}m, min={np.nanmin(data):.1f}, max={np.nanmax(data):.1f})")
    return {
        "path": str(out_path.relative_to(DATA_DIR)).replace("\\", "/"),
        "width": int(data.shape[1]),
        "height": int(data.shape[0]),
        "resolution_m": resolution,
        "crs": TARGET_CRS,
        "utm_bounds": [float(minx), float(miny), float(maxx), float(maxy)],
        "min_val": float(np.nanmin(data)),
        "max_val": float(np.nanmax(data))
    }


def download_mosaic_dem(catalog, bbox_wgs84, out_path, resolution=30.0):
    """Mosaics Copernicus DEM tiles if needed and extracts the windowed corridor."""
    minx, miny, maxx, maxy = get_utm_bounds(bbox_wgs84)
    minx = np.floor(minx / resolution) * resolution
    miny = np.floor(miny / resolution) * resolution
    maxx = np.ceil(maxx / resolution) * resolution
    maxy = np.ceil(maxy / resolution) * resolution
    width = int(round((maxx - minx) / resolution))
    height = int(round((maxy - miny) / resolution))

    dst_transform = rasterio.transform.from_bounds(minx, miny, maxx, maxy, width, height)

    items = list(catalog.search(collections=["cop-dem-glo-30"], bbox=bbox_wgs84).items())
    print(f"[*] Found {len(items)} DEM tiles for {out_path.name}")

    if len(items) == 1:
        src_url = items[0].assets["data"].href
        with rasterio.open(src_url) as src:
            with WarpedVRT(src, crs=TARGET_CRS, transform=dst_transform, width=width, height=height, resampling=Resampling.bilinear) as vrt:
                dem_data = vrt.read(1)
    else:
        dem_data = np.full((height, width), np.nan, dtype=np.float32)
        for it in items:
            src_url = it.assets["data"].href
            with rasterio.open(src_url) as src:
                with WarpedVRT(src, crs=TARGET_CRS, transform=dst_transform, width=width, height=height, resampling=Resampling.bilinear) as vrt:
                    tile_data = vrt.read(1)
                    mask = (tile_data > 0) & (~np.isnan(tile_data))
                    dem_data[mask] = tile_data[mask]

    profile = {
        "driver": "GTiff",
        "height": height,
        "width": width,
        "count": 1,
        "dtype": "float32",
        "crs": TARGET_CRS,
        "transform": dst_transform,
        "compress": "lzw"
    }

    with rasterio.open(out_path, "w", **profile) as dst:
        dst.write(dem_data.astype(np.float32), 1)

    print(f"  [+] Saved {out_path.name} ({width}x{height}, res={resolution}m, min={np.nanmin(dem_data):.1f}, max={np.nanmax(dem_data):.1f})")
    return {
        "path": str(out_path.relative_to(DATA_DIR)).replace("\\", "/"),
        "width": width,
        "height": height,
        "resolution_m": resolution,
        "crs": TARGET_CRS,
        "utm_bounds": [float(minx), float(miny), float(maxx), float(maxy)],
        "min_val": float(np.nanmin(dem_data)),
        "max_val": float(np.nanmax(dem_data))
    }


def main():
    print("=================================================================")
    print("  ACQUIRING REAL GEOSPATIAL RASTERS VIA PLANETARY COMPUTER STAC  ")
    print("=================================================================")

    catalog = pystac_client.Client.open(
        "https://planetarycomputer.microsoft.com/api/stac/v1",
        modifier=planetary_computer.sign_inplace
    )

    manifest_path = RASTERS_DIR / "manifest.json"
    manifest = {
        "target_crs": TARGET_CRS,
        "dem": {},
        "faverges": {
            "s1_scenes": {},
            "s2_scenes": {}
        },
        "gornersee": {
            "s1_scenes": {},
            "s2_scenes": {}
        }
    }

    fav_utm_lake = get_utm_bounds(FAVERGES_LAKE_BBOX)
    gor_utm_lake = get_utm_bounds(GORNERSEE_LAKE_BBOX)

    # -------------------------------------------------------------
    # 1. COPERNICUS DEM GLO-30 RASTERS
    # -------------------------------------------------------------
    print("\n--- 1. Downloading / Verifying Copernicus DEM GLO-30 ---")
    manifest["dem"]["faverges_corridor"] = download_mosaic_dem(
        catalog, FAVERGES_CORRIDOR_BBOX, RASTERS_DIR / "faverges_dem_corridor.tif", resolution=30.0
    )
    manifest["dem"]["faverges_lake"] = download_mosaic_dem(
        catalog, FAVERGES_LAKE_BBOX, RASTERS_DIR / "faverges_dem_lake.tif", resolution=10.0
    )
    manifest["dem"]["gornersee_corridor"] = download_mosaic_dem(
        catalog, GORNERSEE_CORRIDOR_BBOX, RASTERS_DIR / "gornersee_dem_corridor.tif", resolution=30.0
    )
    manifest["dem"]["gornersee_lake"] = download_mosaic_dem(
        catalog, GORNERSEE_LAKE_BBOX, RASTERS_DIR / "gornersee_dem_lake.tif", resolution=10.0
    )

    # -------------------------------------------------------------
    # 2. LAKE FAVERGES SENTINEL-1 GRD SCENES
    # -------------------------------------------------------------
    print("\n--- 2. Downloading Lake Faverges Sentinel-1 GRD ---")
    fav_s1_targets = [
        {"key": "2018_predrainage", "date_range": "2018-07-26/2018-07-27", "desc": "Pre-drainage peak July 2018"},
        {"key": "2018_postdrainage", "date_range": "2018-07-28/2018-07-29", "desc": "Post-drainage July 28 2018"},
        {"key": "2018_minimum", "date_range": "2018-08-01/2018-08-03", "desc": "Post-drainage minimum August 2018"},
        {"key": "2019_summer", "date_range": "2019-08-14/2019-08-16", "desc": "Summer 2019 drainage"},
        {"key": "2020_summer", "date_range": "2020-08-14/2020-08-16", "desc": "Summer 2020 maximum"},
        {"key": "2021_summer", "date_range": "2021-08-14/2021-08-16", "desc": "Summer 2021 maximum"},
        {"key": "2022_summer", "date_range": "2022-08-09/2022-08-11", "desc": "Summer 2022 maximum (S1A)"},
        {"key": "2023_summer", "date_range": "2023-08-11/2023-08-13", "desc": "Summer 2023 maximum (S1A)"},
        {"key": "2024_summer", "date_range": "2024-08-10/2024-08-12", "desc": "Summer 2024 maximum (S1A)"},
        {"key": "2025_summer", "date_range": "2025-08-13/2025-08-15", "desc": "Summer 2025 maximum (S1A)"},
    ]

    for target in fav_s1_targets:
        items = list(catalog.search(collections=["sentinel-1-grd"], bbox=FAVERGES_LAKE_BBOX, datetime=target["date_range"]).items())
        valid_items = []
        for it in items:
            plat = it.properties.get("platform", it.properties.get("sat:platform", "")).upper()
            year = int(it.datetime.strftime("%Y"))
            # Mission check: S1B strictly forbidden after Dec 23, 2021
            if "1B" in plat and year > 2021:
                continue
            valid_items.append(it)

        if not valid_items:
            print(f"[!] Warning: No S1 scene found for Faverges {target['key']}")
            continue

        item = valid_items[0]
        prefix = f"faverges_s1_{target['key']}"
        vv_path = RASTERS_DIR / f"{prefix}_vv.tif"
        vh_path = RASTERS_DIR / f"{prefix}_vh.tif"

        plat = item.properties.get("platform", item.properties.get("sat:platform", "")).upper()
        orbit_state = item.properties.get("sat:orbit_state", "descending")
        rel_orbit = item.properties.get("sat:relative_orbit", None)

        print(f"[*] Downloading {target['desc']}: {item.id} ({plat}, {orbit_state}, orbit {rel_orbit})")
        vv_info = download_windowed_raster(item.assets["vv"].href, vv_path, fav_utm_lake, resolution=10.0, dtype="float32")
        vh_info = download_windowed_raster(item.assets["vh"].href, vh_path, fav_utm_lake, resolution=10.0, dtype="float32")

        manifest["faverges"]["s1_scenes"][target["key"]] = {
            "scene_id": item.id,
            "datetime": item.datetime.isoformat(),
            "date": item.datetime.strftime("%Y-%m-%d"),
            "year": int(item.datetime.strftime("%Y")),
            "platform": plat,
            "orbit_pass": orbit_state.capitalize(),
            "orbit_state": orbit_state,
            "relative_orbit": rel_orbit,
            "vv_path": vv_info["path"],
            "vh_path": vh_info["path"],
            "description": target["desc"]
        }

    # -------------------------------------------------------------
    # 3. LAKE FAVERGES SYNCHRONOUS SENTINEL-2 L2A SCENE
    # -------------------------------------------------------------
    print("\n--- 3. Downloading Lake Faverges Sentinel-2 L2A ---")
    s2_fav_items = list(catalog.search(
        collections=["sentinel-2-l2a"],
        bbox=FAVERGES_LAKE_BBOX,
        datetime="2018-07-28/2018-07-30",
        query={"eo:cloud_cover": {"lt": 15}}
    ).items())

    if s2_fav_items:
        s2_fav = s2_fav_items[0]
        print(f"[*] Downloading S2 Faverges: {s2_fav.id} (clouds={s2_fav.properties.get('eo:cloud_cover'):.1f}%)")
        b03_path = RASTERS_DIR / "faverges_s2_20180729_b03.tif"
        b11_path = RASTERS_DIR / "faverges_s2_20180729_b11.tif"

        b03_info = download_windowed_raster(s2_fav.assets["B03"].href, b03_path, fav_utm_lake, resolution=10.0, dtype="float32")
        b11_info = download_windowed_raster(s2_fav.assets["B11"].href, b11_path, fav_utm_lake, resolution=10.0, dtype="float32")

        manifest["faverges"]["s2_scenes"]["2018_validation"] = {
            "scene_id": s2_fav.id,
            "datetime": s2_fav.datetime.isoformat(),
            "date": s2_fav.datetime.strftime("%Y-%m-%d"),
            "cloud_cover_pct": float(s2_fav.properties.get("eo:cloud_cover", 0.0)),
            "b03_path": b03_info["path"],
            "b11_path": b11_info["path"]
        }

    # -------------------------------------------------------------
    # 4. GORNERSEE SENTINEL-1 GRD SCENES
    # -------------------------------------------------------------
    print("\n--- 4. Downloading Gornersee Sentinel-1 GRD ---")
    gor_s1_targets = [
        {"key": "2018_summer", "date_range": "2018-08-14/2018-08-16", "desc": "Summer 2018"},
        {"key": "2019_summer", "date_range": "2019-08-14/2019-08-16", "desc": "Summer 2019"},
        {"key": "2020_summer", "date_range": "2020-08-14/2020-08-16", "desc": "Summer 2020"},
        {"key": "2021_summer", "date_range": "2021-08-14/2021-08-16", "desc": "Summer 2021"},
        {"key": "2022_summer", "date_range": "2022-08-09/2022-08-11", "desc": "Summer 2022 (S1A)"},
        {"key": "2023_summer", "date_range": "2023-08-11/2023-08-13", "desc": "Summer 2023 (S1A)"},
        {"key": "2024_summer", "date_range": "2024-08-13/2024-08-15", "desc": "Summer 2024 (S1A)"},
        {"key": "2025_summer", "date_range": "2025-08-14/2025-08-16", "desc": "Summer 2025 (S1C)"},
    ]

    for target in gor_s1_targets:
        items = list(catalog.search(collections=["sentinel-1-grd"], bbox=GORNERSEE_LAKE_BBOX, datetime=target["date_range"]).items())
        valid_items = []
        for it in items:
            plat = it.properties.get("platform", it.properties.get("sat:platform", "")).upper()
            year = int(it.datetime.strftime("%Y"))
            if "1B" in plat and year > 2021:
                continue
            valid_items.append(it)

        if not valid_items:
            print(f"[!] Warning: No S1 scene found for Gornersee {target['key']}")
            continue

        item = valid_items[0]
        prefix = f"gornersee_s1_{target['key']}"
        vv_path = RASTERS_DIR / f"{prefix}_vv.tif"
        vh_path = RASTERS_DIR / f"{prefix}_vh.tif"

        plat = item.properties.get("platform", item.properties.get("sat:platform", "")).upper()
        orbit_state = item.properties.get("sat:orbit_state", "ascending")
        rel_orbit = item.properties.get("sat:relative_orbit", None)

        print(f"[*] Downloading {target['desc']}: {item.id} ({plat}, {orbit_state}, orbit {rel_orbit})")
        vv_info = download_windowed_raster(item.assets["vv"].href, vv_path, gor_utm_lake, resolution=10.0, dtype="float32")
        vh_info = download_windowed_raster(item.assets["vh"].href, vh_path, gor_utm_lake, resolution=10.0, dtype="float32")

        manifest["gornersee"]["s1_scenes"][target["key"]] = {
            "scene_id": item.id,
            "datetime": item.datetime.isoformat(),
            "date": item.datetime.strftime("%Y-%m-%d"),
            "year": int(item.datetime.strftime("%Y")),
            "platform": plat,
            "orbit_pass": orbit_state.capitalize(),
            "orbit_state": orbit_state,
            "relative_orbit": rel_orbit,
            "vv_path": vv_info["path"],
            "vh_path": vh_info["path"],
            "description": target["desc"]
        }

    # -------------------------------------------------------------
    # 5. GORNERSEE SENTINEL-2 L2A SCENE
    # -------------------------------------------------------------
    print("\n--- 5. Downloading Gornersee Sentinel-2 L2A ---")
    s2_gor_items = list(catalog.search(
        collections=["sentinel-2-l2a"],
        bbox=GORNERSEE_LAKE_BBOX,
        datetime="2018-08-27/2018-08-30",
        query={"eo:cloud_cover": {"lt": 5}}
    ).items())

    if s2_gor_items:
        s2_gor = s2_gor_items[0]
        print(f"[*] Downloading S2 Gornersee: {s2_gor.id} (clouds={s2_gor.properties.get('eo:cloud_cover'):.1f}%)")
        b03_path = RASTERS_DIR / "gornersee_s2_20180828_b03.tif"
        b11_path = RASTERS_DIR / "gornersee_s2_20180828_b11.tif"

        b03_info = download_windowed_raster(s2_gor.assets["B03"].href, b03_path, gor_utm_lake, resolution=10.0, dtype="float32")
        b11_info = download_windowed_raster(s2_gor.assets["B11"].href, b11_path, gor_utm_lake, resolution=10.0, dtype="float32")

        manifest["gornersee"]["s2_scenes"]["2018_validation"] = {
            "scene_id": s2_gor.id,
            "datetime": s2_gor.datetime.isoformat(),
            "date": s2_gor.datetime.strftime("%Y-%m-%d"),
            "cloud_cover_pct": float(s2_gor.properties.get("eo:cloud_cover", 0.0)),
            "b03_path": b03_info["path"],
            "b11_path": b11_info["path"]
        }

    # Save manifest
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    print(f"\n[OK] Raster acquisition complete. Manifest saved to {manifest_path}")


if __name__ == "__main__":
    main()
