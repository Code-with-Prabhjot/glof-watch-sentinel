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

def fetch_windowed_raster(src_url, out_path, utm_bounds, target_shape=None):
    minx, miny, maxx, maxy = utm_bounds
    with rasterio.open(src_url) as src:
        with WarpedVRT(src, crs=TARGET_CRS) as vrt:
            win = from_bounds(minx, miny, maxx, maxy, transform=vrt.transform)
            if target_shape:
                data = vrt.read(1, window=win, out_shape=target_shape)
            else:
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
    print(f"  [+] Saved {out_path.name} ({data.shape[1]}x{data.shape[0]})")
    return data.shape

def main():
    catalog = pystac_client.Client.open(
        "https://planetarycomputer.microsoft.com/api/stac/v1",
        modifier=planetary_computer.sign_inplace
    )

    fav_utm = get_utm_bounds(FAVERGES_LAKE_BBOX)
    gor_utm = get_utm_bounds(GORNERSEE_LAKE_BBOX)

    # 1. Faverges pre-drainage S2: 2018-07-09
    fav_s2_id = "S2B_MSIL2A_20180709T103019_R108_T32TLS_20201011T135436"
    print(f"[*] Downloading Faverges pre-drainage S2: {fav_s2_id}")
    items_fav = list(catalog.search(collections=["sentinel-2-l2a"], ids=[fav_s2_id]).items())
    if items_fav:
        it = items_fav[0]
        shape_b03 = fetch_windowed_raster(it.assets["B03"].href, RASTERS_DIR / "faverges_s2_20180709_b03.tif", fav_utm)
        fetch_windowed_raster(it.assets["B11"].href, RASTERS_DIR / "faverges_s2_20180709_b11.tif", fav_utm, target_shape=shape_b03)

    # 2. Gornersee synchronous S2: 2018-08-15
    gor_s2_id = "S2B_MSIL2A_20180815T102019_R065_T32TMS_20201011T021525"
    print(f"[*] Downloading Gornersee synchronous S2: {gor_s2_id}")
    items_gor = list(catalog.search(collections=["sentinel-2-l2a"], ids=[gor_s2_id]).items())
    if items_gor:
        it = items_gor[0]
        shape_gor_b03 = fetch_windowed_raster(it.assets["B03"].href, RASTERS_DIR / "gornersee_s2_20180815_b03.tif", gor_utm)
        fetch_windowed_raster(it.assets["B11"].href, RASTERS_DIR / "gornersee_s2_20180815_b11.tif", gor_utm, target_shape=shape_gor_b03)

    print("[*] Completed download of matched S2 pairs.")

if __name__ == "__main__":
    main()
