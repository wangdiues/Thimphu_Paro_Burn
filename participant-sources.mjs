// Where the workshop data come from: one row per data source, shown on page 1 (Setup).
// Taken from the project data manifest (docs/data_manifest/manifest-data.js, 2026-12-02), kept to the sources the
// four practicals use, with the file names as they are in the workshop ZIP. The ZIP already holds every file:
// this list only tells participants where each one was sourced and how to get it for another area or year.
// Each link must also be allowed in tools/check-site.mjs (ALLOWED_EXTERNAL).
export const dataSources = [
  {
    group: "Fire records and fire detections",
    items: [
      {
        name: "DoFPS forest fire records, 2017–2026",
        used: "1, 2, 3, 4",
        provider: "Department of Forests and Park Services (DoFPS)",
        how: "National data, not downloadable. Request the fire incident records from DoFPS.",
        files: ["data/inputs/dofps_incidents_paro_thimphu.csv", "data/inputs/dofps_incidents_2026_supplement.csv"],
      },
      {
        name: "NASA FIRMS active fire (MODIS and VIIRS)",
        used: "1, 4",
        provider: "NASA FIRMS (free)",
        how: "On the download page, create a request for Bhutan, choose MODIS and VIIRS, CSV format and the years. The link arrives by email.",
        links: [["NASA FIRMS download", "https://firms.modaps.eosdis.nasa.gov/download/"]],
        files: ["data/inputs/validation/firms_points.csv", "data/raw/afire/firms_2026_viirs_nrt.csv"],
      },
      {
        name: "MODIS burned area (MCD64A1)",
        used: "1",
        provider: "NASA / USGS (free)",
        how: "Open the dataset in Google Earth Engine (free account) and export the BurnDate band for the study area, or download tiles from NASA Earthdata Search (free login).",
        links: [["Earth Engine: MCD64A1", "https://developers.google.com/earth-engine/datasets/catalog/MODIS_061_MCD64A1"],
                ["NASA Earthdata Search", "https://search.earthdata.nasa.gov/search?q=MCD64A1"]],
        files: ["data/inputs/validation/mcd64a1_burned_pixels.csv"],
      },
    ],
  },
  {
    group: "Satellite imagery",
    items: [
      {
        name: "Landsat 5, 7, 8 and 9, Collection 2 Level 2 (30 m)",
        used: "1, 2, 4",
        provider: "USGS / NASA (free)",
        how: "The workshop composites were made in Google Earth Engine. To download scenes by hand, use EarthExplorer (free account): choose Landsat Collection 2 Level-2, the area and the dates before and after the fire.",
        links: [["USGS EarthExplorer", "https://earthexplorer.usgs.gov/"],
                ["Earth Engine: Landsat", "https://developers.google.com/earth-engine/guides/landsat"]],
        files: ["data/raw/events/", "data/raw/events_seasonal/", "data/raw/landsat_annual_nbr/"],
      },
      {
        name: "Sentinel-2, Level 2A and Level 1C (10–20 m, from 2017)",
        used: "1, 4",
        provider: "ESA Copernicus (free)",
        how: "Sign in to the Copernicus Browser (free account), choose Sentinel-2, set cloud cover below 20 % and pick dates before and after the fire, then download. Practical 04 lists the exact scenes in data/raw/afire/copernicus_products.csv.",
        links: [["Copernicus Browser", "https://browser.dataspace.copernicus.eu/"],
                ["Earth Engine: Sentinel-2 SR", "https://developers.google.com/earth-engine/datasets/catalog/COPERNICUS_S2_SR_HARMONIZED"]],
        files: ["data/raw/events/", "data/raw/events_seasonal/", "data/raw/afire/scenes/"],
      },
    ],
  },
  {
    group: "Land cover",
    items: [
      {
        name: "Dynamic World annual land cover (10 m)",
        used: "1",
        provider: "Google and World Resources Institute (free)",
        how: "Explore it on the Dynamic World map. To download, export the yearly label from the Earth Engine catalogue page.",
        links: [["Dynamic World map", "https://dynamicworld.app/"],
                ["Earth Engine: Dynamic World", "https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_DYNAMICWORLD_V1"]],
        files: ["data/inputs/validation/dw_label_30m_<year>.tif"],
      },
      {
        name: "ESA WorldCover 2021 (10 m)",
        used: "1",
        provider: "European Space Agency (free)",
        how: "Download the tile N27E087 (covers Paro and Thimphu) from the WorldCover portal. No login needed.",
        links: [["ESA WorldCover data access", "https://esa-worldcover.org/en/data-access"]],
        files: ["data/inputs/validation/worldcover2021_30m.tif"],
      },
      {
        name: "Bhutan forest type map",
        used: "1, 4",
        provider: "DoFPS",
        how: "National data, not downloadable. Request it from DoFPS.",
        files: ["data/inputs/forest_type_50m.tif"],
      },
    ],
  },
  {
    group: "Terrain, boundaries, access and fuel",
    items: [
      {
        name: "Copernicus GLO-30 elevation model (30 m)",
        used: "1, 3, 4",
        provider: "ESA Copernicus (free)",
        how: "Download the tile N27 E089 (Paro and Thimphu) from the AWS open data registry. No login needed.",
        links: [["Copernicus DEM on AWS", "https://registry.opendata.aws/copernicus-dem/"]],
        files: ["data/inputs/dem_30m.tif"],
      },
      {
        name: "Dzongkhag and gewog boundaries, village points",
        used: "1, 4",
        provider: "National Land Commission Secretariat (NLCS) and DoFPS",
        how: "National data, not downloadable. Request the boundary and settlement layers from NLCS or DoFPS.",
        files: ["data/inputs/study_area.gpkg", "data/inputs/places_paro_thimphu.gpkg"],
      },
      {
        name: "Walking time to the nearest road",
        used: "3",
        provider: "Made in the parent project from the national road network (NLCS / Ministry of Infrastructure and Transport) and the elevation model",
        how: "The road network is national data: request it from NLCS. The walking-time model was built from it and from the elevation model above.",
        files: ["data/inputs/walk_time_to_road_h_100m.tif"],
      },
      {
        name: "Fuel descriptors from National Forest Inventory 2022 plots",
        used: "1",
        provider: "Forest Monitoring and Information Division (FMID), DoFPS",
        how: "National data, not downloadable. The NFI plot data are requested from DoFPS (FMID); the fuel layer was derived from them in the parent project.",
        files: ["data/inputs/RESTRICTED/fuel_descriptors_2021_2022_100m_RESTRICTED_DERIVED.tif"],
      },
    ],
  },
];
