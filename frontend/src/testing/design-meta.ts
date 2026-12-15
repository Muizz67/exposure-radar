// Test-only: design reference data (docs/design/exposure-radar.html) in the §3.1 meta shape.
// Dev B's mock API serves the same values from /api/meta.
import type { MetaResponse } from '../app/core/api/exposure.types';

export const DESIGN_META: MetaResponse = {
  "countries": [
    "ID",
    "MY",
    "SG",
    "TH"
  ],
  "cities": [
    {
      "name": "George Town",
      "country": "MY",
      "lat": 5.41,
      "lon": 100.31
    },
    {
      "name": "Butterworth",
      "country": "MY",
      "lat": 5.4,
      "lon": 100.42
    },
    {
      "name": "Alor Setar",
      "country": "MY",
      "lat": 6.12,
      "lon": 100.37
    },
    {
      "name": "Sungai Petani",
      "country": "MY",
      "lat": 5.65,
      "lon": 100.49
    },
    {
      "name": "Taiping",
      "country": "MY",
      "lat": 4.85,
      "lon": 100.74
    },
    {
      "name": "Ipoh",
      "country": "MY",
      "lat": 4.6,
      "lon": 101.08
    },
    {
      "name": "Kuala Lumpur",
      "country": "MY",
      "lat": 3.14,
      "lon": 101.69
    },
    {
      "name": "Shah Alam",
      "country": "MY",
      "lat": 3.07,
      "lon": 101.52
    },
    {
      "name": "Klang",
      "country": "MY",
      "lat": 3.04,
      "lon": 101.45
    },
    {
      "name": "Seremban",
      "country": "MY",
      "lat": 2.73,
      "lon": 101.94
    },
    {
      "name": "Melaka",
      "country": "MY",
      "lat": 2.21,
      "lon": 102.25
    },
    {
      "name": "Johor Bahru",
      "country": "MY",
      "lat": 1.52,
      "lon": 103.74
    },
    {
      "name": "Kuantan",
      "country": "MY",
      "lat": 3.82,
      "lon": 103.3
    },
    {
      "name": "Kuala Terengganu",
      "country": "MY",
      "lat": 5.31,
      "lon": 103.11
    },
    {
      "name": "Kota Bharu",
      "country": "MY",
      "lat": 6.11,
      "lon": 102.24
    },
    {
      "name": "Singapore",
      "country": "SG",
      "lat": 1.35,
      "lon": 103.82
    },
    {
      "name": "Hat Yai",
      "country": "TH",
      "lat": 7.01,
      "lon": 100.47
    },
    {
      "name": "Medan",
      "country": "ID",
      "lat": 3.59,
      "lon": 98.67
    }
  ],
  "product_types": [
    "home",
    "shop",
    "car"
  ],
  "presets": [],
  "default_city_threshold": 150000000,
  "forecast_track": {
    "start": "2026-12-15T12:00:00+08:00",
    "step_hours": 6,
    "points": [
      {
        "lat": 6.45,
        "lon": 98.55
      },
      {
        "lat": 6.05,
        "lon": 99.15
      },
      {
        "lat": 5.72,
        "lon": 99.78
      },
      {
        "lat": 5.42,
        "lon": 100.3
      },
      {
        "lat": 5.08,
        "lon": 100.82
      },
      {
        "lat": 4.7,
        "lon": 101.33
      },
      {
        "lat": 4.3,
        "lon": 101.85
      },
      {
        "lat": 3.9,
        "lon": 102.38
      },
      {
        "lat": 3.5,
        "lon": 102.92
      }
    ]
  },
  "flood_zones": [
    {
      "id": "klang",
      "name": "Klang Valley basin",
      "subtitle": "Kuala Lumpur · Shah Alam · Klang",
      "points": [
        {
          "lat": 3.32,
          "lon": 101.38
        },
        {
          "lat": 3.3,
          "lon": 101.62
        },
        {
          "lat": 3.24,
          "lon": 101.82
        },
        {
          "lat": 3.06,
          "lon": 101.8
        },
        {
          "lat": 2.96,
          "lon": 101.62
        },
        {
          "lat": 2.97,
          "lon": 101.36
        }
      ]
    },
    {
      "id": "muda",
      "name": "Sungai Muda basin",
      "subtitle": "Sungai Petani · Butterworth",
      "points": [
        {
          "lat": 5.82,
          "lon": 100.34
        },
        {
          "lat": 5.8,
          "lon": 100.62
        },
        {
          "lat": 5.66,
          "lon": 100.78
        },
        {
          "lat": 5.42,
          "lon": 100.66
        },
        {
          "lat": 5.36,
          "lon": 100.4
        },
        {
          "lat": 5.55,
          "lon": 100.33
        }
      ]
    },
    {
      "id": "kelantan",
      "name": "Kelantan river basin",
      "subtitle": "Kota Bharu",
      "points": [
        {
          "lat": 6.26,
          "lon": 102.06
        },
        {
          "lat": 6.24,
          "lon": 102.36
        },
        {
          "lat": 6.02,
          "lon": 102.42
        },
        {
          "lat": 5.78,
          "lon": 102.28
        },
        {
          "lat": 5.8,
          "lon": 102.08
        },
        {
          "lat": 6.05,
          "lon": 102.02
        }
      ]
    },
    {
      "id": "johor",
      "name": "Johor–Singapore lowlands",
      "subtitle": "Johor Bahru · north Singapore",
      "points": [
        {
          "lat": 1.62,
          "lon": 103.58
        },
        {
          "lat": 1.64,
          "lon": 103.9
        },
        {
          "lat": 1.46,
          "lon": 103.98
        },
        {
          "lat": 1.36,
          "lon": 103.86
        },
        {
          "lat": 1.38,
          "lon": 103.62
        }
      ]
    }
  ]
};
