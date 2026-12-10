/**
 * Bundled residential rules and IANA RDAP Bootstrap routes for ipqc-toolkit (`scripts/_lib/rules-bundle.mjs`).
 * Mirrored from upstream ipqc `curated-lists.ts` & `rdap-bootstrap.ts`.
 * Do not edit rules manually; keep in sync with upstream ipqc rule bundle releases.
 */

export const RULE_BUNDLE_VERSION = "2026.12.10-v1";

export const RDAP_BOOTSTRAP_VERSION = "iana-cc0:v4=2019-06-07,v6=2024-11-01";

export const CURATED_CLOUD_HOSTING_ORGS = [
  {
    "id": "aws",
    "canonicalName": "Amazon Web Services (AWS)",
    "patterns": [
      "AMAZON",
      "AMAZON WEB SERVICES",
      "AMAZON DATA SERVICES",
      "AMAZON TECHNOLOGIES",
      "AWS"
    ],
    "source": "AWS IP Ranges / ARIN & RIPE RDAP"
  },
  {
    "id": "gcp",
    "canonicalName": "Google Cloud (GCP)",
    "patterns": [
      "GOOGLE LLC",
      "GOOGLE CLOUD",
      "GOOGLE IRELAND",
      "GOOGLE"
    ],
    "excludePatterns": [
      "GOOGLE FIBER"
    ],
    "source": "Google Cloud IP Ranges / ARIN & RIPE RDAP"
  },
  {
    "id": "azure",
    "canonicalName": "Microsoft Azure",
    "patterns": [
      "MICROSOFT CORPORATION",
      "MICROSOFT AZURE",
      "MICROSOFT LIMITED"
    ],
    "source": "Azure IP Ranges / ARIN RDAP"
  },
  {
    "id": "oracle",
    "canonicalName": "Oracle Cloud",
    "patterns": [
      "ORACLE CORPORATION",
      "ORACLE CLOUD",
      "ORACLE AMERICA"
    ],
    "source": "Oracle Cloud Infrastructure IP Ranges / ARIN RDAP"
  },
  {
    "id": "alibaba",
    "canonicalName": "Alibaba Cloud",
    "patterns": [
      "ALIBABA",
      "ALIBABA CLOUD",
      "ALIYUN",
      "ALIBABA.COM"
    ],
    "source": "Alibaba Cloud / APNIC & ARIN RDAP"
  },
  {
    "id": "tencent",
    "canonicalName": "Tencent Cloud",
    "patterns": [
      "TENCENT",
      "TENCENT CLOUD",
      "SHENZHEN TENCENT"
    ],
    "source": "Tencent Cloud / APNIC & ARIN RDAP"
  },
  {
    "id": "huawei",
    "canonicalName": "Huawei Cloud",
    "patterns": [
      "HUAWEI CLOUD",
      "HUAWEI INTERNATIONAL",
      "HUAWEI SOFTWARE TECHNOLOGIES"
    ],
    "source": "Huawei Cloud / APNIC & RIPE RDAP"
  },
  {
    "id": "vultr",
    "canonicalName": "Vultr (The Constant Company)",
    "patterns": [
      "VULTR",
      "VULTR HOLDINGS",
      "THE CONSTANT COMPANY",
      "CHOOPA"
    ],
    "source": "PeeringDB / ARIN RDAP (Vultr Holdings)"
  },
  {
    "id": "digitalocean",
    "canonicalName": "DigitalOcean",
    "patterns": [
      "DIGITALOCEAN"
    ],
    "source": "DigitalOcean GeoFeed / ARIN RDAP"
  },
  {
    "id": "hetzner",
    "canonicalName": "Hetzner Online",
    "patterns": [
      "HETZNER",
      "HETZNER ONLINE"
    ],
    "source": "PeeringDB / RIPE RDAP (Hetzner Online GmbH)"
  },
  {
    "id": "ovh",
    "canonicalName": "OVHcloud",
    "patterns": [
      "OVH",
      "OVH SAS",
      "OVHCLOUD",
      "OVH HOSTING",
      "OVH US"
    ],
    "source": "PeeringDB / RIPE & ARIN RDAP (OVH)"
  },
  {
    "id": "linode",
    "canonicalName": "Linode / Akamai Connected Cloud",
    "patterns": [
      "LINODE",
      "AKAMAI CONNECTED CLOUD",
      "AKAMAI TECHNOLOGIES"
    ],
    "source": "Linode GeoFeed / Akamai ARIN RDAP"
  },
  {
    "id": "contabo",
    "canonicalName": "Contabo",
    "patterns": [
      "CONTABO"
    ],
    "source": "PeeringDB / RIPE & ARIN RDAP (Contabo)"
  },
  {
    "id": "leaseweb",
    "canonicalName": "Leaseweb",
    "patterns": [
      "LEASEWEB"
    ],
    "source": "PeeringDB / RIPE & ARIN RDAP (Leaseweb)"
  },
  {
    "id": "scaleway",
    "canonicalName": "Scaleway / Online SAS",
    "patterns": [
      "SCALEWAY",
      "ONLINE SAS",
      "ONLINE S.A.S."
    ],
    "source": "PeeringDB / RIPE RDAP (Scaleway)"
  },
  {
    "id": "m247",
    "canonicalName": "M247",
    "patterns": [
      "M247"
    ],
    "source": "PeeringDB / RIPE RDAP (M247)"
  },
  {
    "id": "datacamp",
    "canonicalName": "Datacamp / CDN77",
    "patterns": [
      "DATACAMP",
      "DATACAMP LIMITED",
      "CDN77"
    ],
    "source": "PeeringDB / RIPE RDAP (Datacamp Limited)"
  },
  {
    "id": "cloudflare",
    "canonicalName": "Cloudflare",
    "patterns": [
      "CLOUDFLARE"
    ],
    "source": "Cloudflare IP Ranges / ARIN RDAP"
  },
  {
    "id": "fastly",
    "canonicalName": "Fastly",
    "patterns": [
      "FASTLY"
    ],
    "source": "Fastly Public IP List / ARIN RDAP"
  },
  {
    "id": "ibm_softlayer",
    "canonicalName": "IBM Cloud / SoftLayer",
    "patterns": [
      "SOFTLAYER",
      "IBM CLOUD"
    ],
    "source": "detect-radar (MIT) / ARIN RDAP"
  },
  {
    "id": "it7_bwh",
    "canonicalName": "IT7 Networks (BandwagonHost)",
    "patterns": [
      "IT7 NETWORKS",
      "BANDWAGONHOST"
    ],
    "source": "detect-radar (MIT) / ARIN RDAP"
  },
  {
    "id": "gcore",
    "canonicalName": "G-Core Labs",
    "patterns": [
      "G-CORE",
      "GCORE"
    ],
    "source": "PeeringDB / RIPE RDAP"
  },
  {
    "id": "netcup",
    "canonicalName": "netcup",
    "patterns": [
      "NETCUP"
    ],
    "source": "PeeringDB / RIPE RDAP"
  },
  {
    "id": "hosthatch",
    "canonicalName": "HostHatch",
    "patterns": [
      "HOSTHATCH"
    ],
    "source": "PeeringDB / RIPE & ARIN RDAP"
  },
  {
    "id": "frantech_buyvm",
    "canonicalName": "FranTech / BuyVM",
    "patterns": [
      "FRANTECH",
      "BUYVM"
    ],
    "source": "PeeringDB / ARIN RDAP"
  },
  {
    "id": "colocrossing",
    "canonicalName": "ColoCrossing",
    "patterns": [
      "COLOCROSSING"
    ],
    "source": "ARIN RDAP"
  },
  {
    "id": "quadranet",
    "canonicalName": "QuadraNet",
    "patterns": [
      "QUADRANET"
    ],
    "source": "ARIN RDAP"
  },
  {
    "id": "hostwinds",
    "canonicalName": "Hostwinds",
    "patterns": [
      "HOSTWINDS"
    ],
    "source": "ARIN RDAP"
  },
  {
    "id": "psychz",
    "canonicalName": "Psychz Networks",
    "patterns": [
      "PSYCHZ"
    ],
    "source": "ARIN RDAP"
  },
  {
    "id": "kamatera",
    "canonicalName": "Kamatera",
    "patterns": [
      "KAMATERA"
    ],
    "source": "PeeringDB / ARIN & RIPE RDAP"
  },
  {
    "id": "selectel",
    "canonicalName": "Selectel",
    "patterns": [
      "SELECTEL"
    ],
    "source": "PeeringDB / RIPE RDAP"
  },
  {
    "id": "timeweb",
    "canonicalName": "TimeWeb",
    "patterns": [
      "TIMEWEB"
    ],
    "source": "RIPE RDAP"
  },
  {
    "id": "aeza",
    "canonicalName": "Aeza Group",
    "patterns": [
      "AEZA"
    ],
    "source": "RIPE RDAP"
  },
  {
    "id": "flyio",
    "canonicalName": "Fly.io",
    "patterns": [
      "FLY.IO"
    ],
    "source": "ARIN RDAP"
  }
];

export const CURATED_IP_LEASING_ORGS = [
  {
    "id": "ipxo",
    "canonicalName": "IPXO",
    "patterns": [
      "IPXO",
      "IPXO LLC",
      "IPXO LIMITED"
    ],
    "source": "IPXO Marketplace / ARIN & RIPE RDAP"
  },
  {
    "id": "ipv4_global",
    "canonicalName": "IPv4.Global (Hilco Streambank)",
    "patterns": [
      "IPV4.GLOBAL",
      "IPV4 GLOBAL",
      "HILCO STREAMBANK"
    ],
    "source": "IPv4.Global / ARIN & RIPE RDAP"
  },
  {
    "id": "interlir",
    "canonicalName": "InterLIR",
    "patterns": [
      "INTERLIR",
      "INTERLIR GMBH"
    ],
    "source": "InterLIR / RIPE NCC LIR Registry"
  },
  {
    "id": "logicweb",
    "canonicalName": "LogicWeb",
    "patterns": [
      "LOGICWEB",
      "LOGICWEB INC"
    ],
    "source": "LogicWeb / ARIN & RIPE RDAP"
  }
];

export const CURATED_ISP_ORG_ALIASES = [
  {
    "id": "comcast",
    "canonicalName": "Comcast Cable / Comcast IP Services",
    "aliases": [
      "Comcast Cable",
      "Comcast Cable Communications",
      "Comcast IP Services",
      "Comcast Business",
      "Comcast"
    ],
    "source": "ARIN RDAP (AS7922 / BAYAREA-CPE-48 实测对比)"
  },
  {
    "id": "charter_spectrum",
    "canonicalName": "Charter Communications / Spectrum",
    "aliases": [
      "Charter Communications",
      "Spectrum",
      "Time Warner Cable",
      "Time Warner Cable Internet",
      "Bright House Networks"
    ],
    "source": "ARIN RDAP / PeeringDB (AS20115 / AS11426 / AS11427 / AS10796 / AS20001)"
  },
  {
    "id": "att",
    "canonicalName": "AT&T Services / AT&T Internet",
    "aliases": [
      "AT&T",
      "AT&T Services",
      "AT&T Internet Services",
      "AT&T Corp",
      "AT&T Enterprises",
      "SBC Internet Services",
      "BellSouth.net"
    ],
    "source": "ARIN RDAP / PeeringDB (AS7018)"
  },
  {
    "id": "verizon",
    "canonicalName": "Verizon / Verizon Online",
    "aliases": [
      "Verizon",
      "Verizon Business",
      "Verizon Online",
      "Verizon Fios",
      "MCI Communications"
    ],
    "source": "ARIN RDAP / PeeringDB (AS701)"
  },
  {
    "id": "cox",
    "canonicalName": "Cox Communications",
    "aliases": [
      "Cox Communications",
      "Cox"
    ],
    "source": "ARIN RDAP / PeeringDB (AS22773)"
  },
  {
    "id": "frontier",
    "canonicalName": "Frontier Communications",
    "aliases": [
      "Frontier Communications",
      "Frontier"
    ],
    "source": "ARIN RDAP / PeeringDB (AS5650)"
  },
  {
    "id": "deutsche_telekom",
    "canonicalName": "Deutsche Telekom AG",
    "aliases": [
      "Deutsche Telekom",
      "Deutsche Telekom AG",
      "DTAG"
    ],
    "source": "RIPE RDAP / PeeringDB (AS3320)"
  },
  {
    "id": "bt",
    "canonicalName": "BT Group / British Telecommunications",
    "aliases": [
      "BT",
      "BT Group",
      "British Telecom",
      "British Telecommunications",
      "BT Public Internet Service"
    ],
    "source": "RIPE RDAP / PeeringDB (AS2856)"
  },
  {
    "id": "virgin_media",
    "canonicalName": "Virgin Media",
    "aliases": [
      "Virgin Media",
      "Virgin Media Limited",
      "NTL"
    ],
    "source": "RIPE RDAP / PeeringDB (AS5089)"
  },
  {
    "id": "orange_fr",
    "canonicalName": "Orange S.A.",
    "aliases": [
      "Orange",
      "Orange S.A.",
      "Orange France",
      "France Telecom"
    ],
    "source": "RIPE RDAP / PeeringDB (AS3215)"
  },
  {
    "id": "free_sas",
    "canonicalName": "Free SAS / Proxad",
    "aliases": [
      "Free SAS",
      "Proxad",
      "Iliad"
    ],
    "source": "RIPE RDAP / PeeringDB (AS12322)"
  },
  {
    "id": "swisscom",
    "canonicalName": "Swisscom",
    "aliases": [
      "Swisscom",
      "Swisscom (Schweiz) AG"
    ],
    "source": "RIPE RDAP / PeeringDB (AS3303)"
  },
  {
    "id": "kpn",
    "canonicalName": "KPN B.V.",
    "aliases": [
      "KPN",
      "KPN B.V."
    ],
    "source": "RIPE RDAP / PeeringDB (AS1136)"
  },
  {
    "id": "liberty_global",
    "canonicalName": "Liberty Global / Ziggo",
    "aliases": [
      "Liberty Global",
      "Liberty Global Europe Holding",
      "VodafoneZiggo",
      "Ziggo"
    ],
    "source": "RIPE RDAP / PeeringDB (AS6830)"
  },
  {
    "id": "telstra",
    "canonicalName": "Telstra",
    "aliases": [
      "Telstra",
      "Telstra Limited",
      "Telstra Corporation"
    ],
    "source": "APNIC RDAP / PeeringDB (AS1221)"
  },
  {
    "id": "china_telecom",
    "canonicalName": "China Telecom",
    "aliases": [
      "China Telecom",
      "China Telecom Group",
      "CHINANET",
      "CHINANET-BACKBONE"
    ],
    "source": "APNIC RDAP / PeeringDB (AS4134)"
  },
  {
    "id": "china_unicom",
    "canonicalName": "China Unicom",
    "aliases": [
      "China Unicom",
      "China Unicom Group",
      "CNC Group",
      "China Netcom"
    ],
    "source": "APNIC RDAP / PeeringDB (AS4837)"
  },
  {
    "id": "hkt",
    "canonicalName": "HKT / Netvigator",
    "aliases": [
      "HKT",
      "HKT Limited",
      "Hong Kong Telecommunications",
      "PCCW-HKT",
      "Netvigator"
    ],
    "source": "APNIC RDAP / PeeringDB (AS4760)"
  },
  {
    "id": "singtel",
    "canonicalName": "Singtel / SingNet",
    "aliases": [
      "Singtel",
      "SingNet",
      "Singapore Telecommunications"
    ],
    "source": "APNIC RDAP / PeeringDB (AS9506)"
  },
  {
    "id": "chunghwa",
    "canonicalName": "Chunghwa Telecom (HiNet)",
    "aliases": [
      "Chunghwa Telecom",
      "HiNet",
      "Data Communication Business Group"
    ],
    "source": "APNIC RDAP / PeeringDB (AS3462)"
  },
  {
    "id": "ntt_ocn",
    "canonicalName": "NTT Communications / OCN",
    "aliases": [
      "NTT Communications",
      "NTT DOCOMO BUSINESS",
      "NTT Resonant",
      "OCN"
    ],
    "source": "APNIC RDAP / PeeringDB (AS4713)"
  },
  {
    "id": "kddi",
    "canonicalName": "KDDI",
    "aliases": [
      "KDDI",
      "KDDI CORPORATION"
    ],
    "source": "APNIC RDAP / PeeringDB (AS2516)"
  },
  {
    "id": "softbank",
    "canonicalName": "SoftBank",
    "aliases": [
      "SoftBank",
      "SoftBank Corp",
      "SoftBank BB"
    ],
    "source": "APNIC RDAP / PeeringDB (AS17676)"
  },
  {
    "id": "kt",
    "canonicalName": "Korea Telecom (KT)",
    "aliases": [
      "Korea Telecom",
      "KT",
      "KT Corporation"
    ],
    "source": "APNIC RDAP / PeeringDB (AS4766)"
  },
  {
    "id": "sk_broadband",
    "canonicalName": "SK Broadband",
    "aliases": [
      "SK Broadband",
      "Hanaro Telecom"
    ],
    "source": "APNIC RDAP / PeeringDB (AS9318)"
  },
  {
    "id": "lg_uplus",
    "canonicalName": "LG Uplus / LG HelloVision",
    "aliases": [
      "LG Uplus",
      "LG HelloVision",
      "LG Dacom"
    ],
    "source": "APNIC RDAP / PeeringDB (AS38091)"
  },
  {
    "id": "veon_beeline",
    "canonicalName": "VEON / Beeline / VimpelCom",
    "aliases": [
      "VEON",
      "Beeline",
      "VimpelCom",
      "PJSC VimpelCom"
    ],
    "source": "RIPE RDAP / PeeringDB (AS3216)"
  },
  {
    "id": "rostelecom",
    "canonicalName": "Rostelecom",
    "aliases": [
      "Rostelecom",
      "PJSC Rostelecom"
    ],
    "source": "RIPE RDAP / PeeringDB"
  },
  {
    "id": "ctm",
    "canonicalName": "CTM Macau",
    "aliases": [
      "CTM",
      "Companhia de Telecomunicacoes de Macau"
    ],
    "source": "APNIC RDAP / PeeringDB (AS4609)"
  }
];

export const CURATED_HOSTING_KEYWORDS = [
  {
    "keyword": "DATACENTER",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "DATA-CENTER",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "DATA CENTER",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "HOSTING",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "CLOUD",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "VPS",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "VDS",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "DEDICATED",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "COLOCATION",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "COLO",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "SERVER",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "SERVERS",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "PROXY",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "VPN",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "TOR",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "RELAY",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "IDC",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "KVM",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "BAREMETAL",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "BARE-METAL",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "EC2",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  },
  {
    "keyword": "DROPLET",
    "source": "IPQC 受控机房与匿名出口词表（完整词边界匹配）"
  }
];

export const CURATED_ACCESS_KEYWORDS = [
  {
    "keyword": "CPE",
    "source": "IPQC 受控宽带接入词表（完整词边界匹配）"
  },
  {
    "keyword": "BROADBAND",
    "source": "IPQC 受控宽带接入词表（完整词边界匹配）"
  },
  {
    "keyword": "DYNAMIC",
    "source": "IPQC 受控宽带接入词表（完整词边界匹配）"
  },
  {
    "keyword": "POOL",
    "source": "IPQC 受控宽带接入词表（完整词边界匹配）"
  },
  {
    "keyword": "DSL",
    "source": "IPQC 受控宽带接入词表（完整词边界匹配）"
  },
  {
    "keyword": "ADSL",
    "source": "IPQC 受控宽带接入词表（完整词边界匹配）"
  },
  {
    "keyword": "VDSL",
    "source": "IPQC 受控宽带接入词表（完整词边界匹配）"
  },
  {
    "keyword": "FTTH",
    "source": "IPQC 受控宽带接入词表（完整词边界匹配）"
  },
  {
    "keyword": "FTTP",
    "source": "IPQC 受控宽带接入词表（完整词边界匹配）"
  },
  {
    "keyword": "FIBER",
    "source": "IPQC 受控宽带接入词表（完整词边界匹配）"
  },
  {
    "keyword": "FIBRE",
    "source": "IPQC 受控宽带接入词表（完整词边界匹配）"
  },
  {
    "keyword": "RESIDENTIAL",
    "source": "IPQC 受控宽带接入词表（完整词边界匹配）"
  },
  {
    "keyword": "CABLE",
    "source": "IPQC 受控宽带接入词表（完整词边界匹配）"
  },
  {
    "keyword": "DIALUP",
    "source": "IPQC 受控宽带接入词表（完整词边界匹配）"
  },
  {
    "keyword": "DIAL-UP",
    "source": "IPQC 受控宽带接入词表（完整词边界匹配）"
  },
  {
    "keyword": "HOME",
    "source": "IPQC 受控宽带接入词表（完整词边界匹配）"
  },
  {
    "keyword": "GPON",
    "source": "IPQC 受控宽带接入词表（完整词边界匹配）"
  },
  {
    "keyword": "PPPOE",
    "source": "IPQC 受控宽带接入词表（完整词边界匹配）"
  },
  {
    "keyword": "XDSL",
    "source": "IPQC 受控宽带接入词表（完整词边界匹配）"
  },
  {
    "keyword": "HSD",
    "source": "IPQC 受控宽带接入词表（完整词边界匹配）"
  }
];

export const CURATED_STATIC_KEYWORDS = [
  {
    "keyword": "STATIC",
    "source": "IPQC 静态宽带标记词表（完整词边界匹配）"
  }
];

export const CURATED_HOSTING_PTR_SUFFIXES = [
  {
    "suffix": "compute.amazonaws.com",
    "provider": "AWS EC2",
    "source": "AWS Public Documentation"
  },
  {
    "suffix": "amazonaws.com",
    "provider": "AWS",
    "source": "AWS Public Documentation"
  },
  {
    "suffix": "googleusercontent.com",
    "provider": "Google Cloud",
    "source": "Google Cloud Documentation"
  },
  {
    "suffix": "cloudapp.azure.com",
    "provider": "Microsoft Azure",
    "source": "Microsoft Azure Documentation"
  },
  {
    "suffix": "cloudapp.net",
    "provider": "Microsoft Azure",
    "source": "Microsoft Azure Documentation"
  },
  {
    "suffix": "azurewebsites.net",
    "provider": "Microsoft Azure",
    "source": "Microsoft Azure Documentation"
  },
  {
    "suffix": "vultr.com",
    "provider": "Vultr",
    "source": "Vultr PTR Convention"
  },
  {
    "suffix": "vultrusercontent.com",
    "provider": "Vultr",
    "source": "Vultr PTR Convention"
  },
  {
    "suffix": "choopa.net",
    "provider": "Vultr / Choopa",
    "source": "ARIN / PTR Convention"
  },
  {
    "suffix": "digitaloceandroplets.com",
    "provider": "DigitalOcean",
    "source": "DigitalOcean PTR Convention"
  },
  {
    "suffix": "digitalocean.com",
    "provider": "DigitalOcean",
    "source": "DigitalOcean PTR Convention"
  },
  {
    "suffix": "hetzner.com",
    "provider": "Hetzner",
    "source": "Hetzner Online PTR Convention"
  },
  {
    "suffix": "hetzner.de",
    "provider": "Hetzner",
    "source": "Hetzner Online PTR Convention"
  },
  {
    "suffix": "your-server.de",
    "provider": "Hetzner",
    "source": "Hetzner Online PTR Convention"
  },
  {
    "suffix": "ovh.net",
    "provider": "OVHcloud",
    "source": "OVH PTR Convention"
  },
  {
    "suffix": "ovh.ca",
    "provider": "OVHcloud",
    "source": "OVH PTR Convention"
  },
  {
    "suffix": "ovh.com",
    "provider": "OVHcloud",
    "source": "OVH PTR Convention"
  },
  {
    "suffix": "kimsufi.com",
    "provider": "OVH / Kimsufi",
    "source": "OVH PTR Convention"
  },
  {
    "suffix": "soyoustart.com",
    "provider": "OVH / So you Start",
    "source": "OVH PTR Convention"
  },
  {
    "suffix": "linodeusercontent.com",
    "provider": "Linode / Akamai Connected Cloud",
    "source": "Linode Documentation"
  },
  {
    "suffix": "members.linode.com",
    "provider": "Linode / Akamai Connected Cloud",
    "source": "Linode Documentation"
  },
  {
    "suffix": "linode.com",
    "provider": "Linode / Akamai Connected Cloud",
    "source": "Linode Documentation"
  },
  {
    "suffix": "contaboserver.net",
    "provider": "Contabo",
    "source": "Contabo PTR Convention"
  },
  {
    "suffix": "contabo.host",
    "provider": "Contabo",
    "source": "Contabo PTR Convention"
  },
  {
    "suffix": "leaseweb.com",
    "provider": "Leaseweb",
    "source": "Leaseweb PTR Convention"
  },
  {
    "suffix": "leaseweb.net",
    "provider": "Leaseweb",
    "source": "Leaseweb PTR Convention"
  },
  {
    "suffix": "scaleway.com",
    "provider": "Scaleway",
    "source": "Scaleway PTR Convention"
  },
  {
    "suffix": "online.net",
    "provider": "Scaleway / Online",
    "source": "Scaleway PTR Convention"
  },
  {
    "suffix": "rev.poneytelecom.eu",
    "provider": "Scaleway / Online",
    "source": "Scaleway PTR Convention"
  },
  {
    "suffix": "oraclecloud.com",
    "provider": "Oracle Cloud",
    "source": "Oracle Cloud PTR Convention"
  },
  {
    "suffix": "oraclevcn.com",
    "provider": "Oracle Cloud",
    "source": "Oracle Cloud PTR Convention"
  },
  {
    "suffix": "alibabacloud.com",
    "provider": "Alibaba Cloud",
    "source": "Alibaba Cloud PTR Convention"
  },
  {
    "suffix": "m247.com",
    "provider": "M247",
    "source": "M247 PTR Convention"
  },
  {
    "suffix": "m247.ro",
    "provider": "M247",
    "source": "M247 PTR Convention"
  },
  {
    "suffix": "cdn77.com",
    "provider": "Datacamp / CDN77",
    "source": "Datacamp PTR Convention"
  },
  {
    "suffix": "datacamp.co.uk",
    "provider": "Datacamp",
    "source": "Datacamp PTR Convention"
  },
  {
    "suffix": "netcup.net",
    "provider": "netcup",
    "source": "netcup PTR Convention"
  },
  {
    "suffix": "psychz.net",
    "provider": "Psychz Networks",
    "source": "Psychz PTR Convention"
  },
  {
    "suffix": "colocrossing.com",
    "provider": "ColoCrossing",
    "source": "ColoCrossing PTR Convention"
  },
  {
    "suffix": "quadranet.com",
    "provider": "QuadraNet",
    "source": "QuadraNet PTR Convention"
  },
  {
    "suffix": "hostwinds.com",
    "provider": "Hostwinds",
    "source": "Hostwinds PTR Convention"
  },
  {
    "suffix": "buyvm.net",
    "provider": "BuyVM / FranTech",
    "source": "FranTech PTR Convention"
  },
  {
    "suffix": "frantech.ca",
    "provider": "BuyVM / FranTech",
    "source": "FranTech PTR Convention"
  }
];

export const RDAP_REGISTRY_BASE_URLS = {
  "arin": [
    "https://rdap.arin.net/registry/"
  ],
  "ripe": [
    "https://rdap.db.ripe.net/"
  ],
  "apnic": [
    "https://rdap.apnic.net/"
  ],
  "lacnic": [
    "https://rdap.lacnic.net/rdap/"
  ],
  "afrinic": [
    "https://rdap.afrinic.net/rdap/"
  ]
};

export const RDAP_IPV4_ROUTES = [
  [
    16777216,
    8,
    "apnic",
    "1.0.0.0/8"
  ],
  [
    33554432,
    8,
    "ripe",
    "2.0.0.0/8"
  ],
  [
    50331648,
    8,
    "arin",
    "3.0.0.0/8"
  ],
  [
    67108864,
    8,
    "arin",
    "4.0.0.0/8"
  ],
  [
    83886080,
    8,
    "ripe",
    "5.0.0.0/8"
  ],
  [
    100663296,
    8,
    "arin",
    "6.0.0.0/8"
  ],
  [
    117440512,
    8,
    "arin",
    "7.0.0.0/8"
  ],
  [
    134217728,
    8,
    "arin",
    "8.0.0.0/8"
  ],
  [
    150994944,
    8,
    "arin",
    "9.0.0.0/8"
  ],
  [
    184549376,
    8,
    "arin",
    "11.0.0.0/8"
  ],
  [
    201326592,
    8,
    "arin",
    "12.0.0.0/8"
  ],
  [
    218103808,
    8,
    "arin",
    "13.0.0.0/8"
  ],
  [
    234881024,
    8,
    "apnic",
    "14.0.0.0/8"
  ],
  [
    251658240,
    8,
    "arin",
    "15.0.0.0/8"
  ],
  [
    268435456,
    8,
    "arin",
    "16.0.0.0/8"
  ],
  [
    285212672,
    8,
    "arin",
    "17.0.0.0/8"
  ],
  [
    301989888,
    8,
    "arin",
    "18.0.0.0/8"
  ],
  [
    318767104,
    8,
    "arin",
    "19.0.0.0/8"
  ],
  [
    335544320,
    8,
    "arin",
    "20.0.0.0/8"
  ],
  [
    352321536,
    8,
    "arin",
    "21.0.0.0/8"
  ],
  [
    369098752,
    8,
    "arin",
    "22.0.0.0/8"
  ],
  [
    385875968,
    8,
    "arin",
    "23.0.0.0/8"
  ],
  [
    402653184,
    8,
    "arin",
    "24.0.0.0/8"
  ],
  [
    419430400,
    8,
    "ripe",
    "25.0.0.0/8"
  ],
  [
    436207616,
    8,
    "arin",
    "26.0.0.0/8"
  ],
  [
    452984832,
    8,
    "apnic",
    "27.0.0.0/8"
  ],
  [
    469762048,
    8,
    "arin",
    "28.0.0.0/8"
  ],
  [
    486539264,
    8,
    "arin",
    "29.0.0.0/8"
  ],
  [
    503316480,
    8,
    "arin",
    "30.0.0.0/8"
  ],
  [
    520093696,
    8,
    "ripe",
    "31.0.0.0/8"
  ],
  [
    536870912,
    8,
    "arin",
    "32.0.0.0/8"
  ],
  [
    553648128,
    8,
    "arin",
    "33.0.0.0/8"
  ],
  [
    570425344,
    8,
    "arin",
    "34.0.0.0/8"
  ],
  [
    587202560,
    8,
    "arin",
    "35.0.0.0/8"
  ],
  [
    603979776,
    8,
    "apnic",
    "36.0.0.0/8"
  ],
  [
    620756992,
    8,
    "ripe",
    "37.0.0.0/8"
  ],
  [
    637534208,
    8,
    "arin",
    "38.0.0.0/8"
  ],
  [
    654311424,
    8,
    "apnic",
    "39.0.0.0/8"
  ],
  [
    671088640,
    8,
    "arin",
    "40.0.0.0/8"
  ],
  [
    687865856,
    8,
    "afrinic",
    "41.0.0.0/8"
  ],
  [
    704643072,
    8,
    "apnic",
    "42.0.0.0/8"
  ],
  [
    721420288,
    8,
    "apnic",
    "43.0.0.0/8"
  ],
  [
    738197504,
    8,
    "arin",
    "44.0.0.0/8"
  ],
  [
    754974720,
    8,
    "arin",
    "45.0.0.0/8"
  ],
  [
    771751936,
    8,
    "ripe",
    "46.0.0.0/8"
  ],
  [
    788529152,
    8,
    "arin",
    "47.0.0.0/8"
  ],
  [
    805306368,
    8,
    "arin",
    "48.0.0.0/8"
  ],
  [
    822083584,
    8,
    "apnic",
    "49.0.0.0/8"
  ],
  [
    838860800,
    8,
    "arin",
    "50.0.0.0/8"
  ],
  [
    855638016,
    8,
    "ripe",
    "51.0.0.0/8"
  ],
  [
    872415232,
    8,
    "arin",
    "52.0.0.0/8"
  ],
  [
    889192448,
    8,
    "ripe",
    "53.0.0.0/8"
  ],
  [
    905969664,
    8,
    "arin",
    "54.0.0.0/8"
  ],
  [
    922746880,
    8,
    "arin",
    "55.0.0.0/8"
  ],
  [
    939524096,
    8,
    "arin",
    "56.0.0.0/8"
  ],
  [
    956301312,
    8,
    "ripe",
    "57.0.0.0/8"
  ],
  [
    973078528,
    8,
    "apnic",
    "58.0.0.0/8"
  ],
  [
    989855744,
    8,
    "apnic",
    "59.0.0.0/8"
  ],
  [
    1006632960,
    8,
    "apnic",
    "60.0.0.0/8"
  ],
  [
    1023410176,
    8,
    "apnic",
    "61.0.0.0/8"
  ],
  [
    1040187392,
    8,
    "ripe",
    "62.0.0.0/8"
  ],
  [
    1056964608,
    8,
    "arin",
    "63.0.0.0/8"
  ],
  [
    1073741824,
    8,
    "arin",
    "64.0.0.0/8"
  ],
  [
    1090519040,
    8,
    "arin",
    "65.0.0.0/8"
  ],
  [
    1107296256,
    8,
    "arin",
    "66.0.0.0/8"
  ],
  [
    1124073472,
    8,
    "arin",
    "67.0.0.0/8"
  ],
  [
    1140850688,
    8,
    "arin",
    "68.0.0.0/8"
  ],
  [
    1157627904,
    8,
    "arin",
    "69.0.0.0/8"
  ],
  [
    1174405120,
    8,
    "arin",
    "70.0.0.0/8"
  ],
  [
    1191182336,
    8,
    "arin",
    "71.0.0.0/8"
  ],
  [
    1207959552,
    8,
    "arin",
    "72.0.0.0/8"
  ],
  [
    1224736768,
    8,
    "arin",
    "73.0.0.0/8"
  ],
  [
    1241513984,
    8,
    "arin",
    "74.0.0.0/8"
  ],
  [
    1258291200,
    8,
    "arin",
    "75.0.0.0/8"
  ],
  [
    1275068416,
    8,
    "arin",
    "76.0.0.0/8"
  ],
  [
    1291845632,
    8,
    "ripe",
    "77.0.0.0/8"
  ],
  [
    1308622848,
    8,
    "ripe",
    "78.0.0.0/8"
  ],
  [
    1325400064,
    8,
    "ripe",
    "79.0.0.0/8"
  ],
  [
    1342177280,
    8,
    "ripe",
    "80.0.0.0/8"
  ],
  [
    1358954496,
    8,
    "ripe",
    "81.0.0.0/8"
  ],
  [
    1375731712,
    8,
    "ripe",
    "82.0.0.0/8"
  ],
  [
    1392508928,
    8,
    "ripe",
    "83.0.0.0/8"
  ],
  [
    1409286144,
    8,
    "ripe",
    "84.0.0.0/8"
  ],
  [
    1426063360,
    8,
    "ripe",
    "85.0.0.0/8"
  ],
  [
    1442840576,
    8,
    "ripe",
    "86.0.0.0/8"
  ],
  [
    1459617792,
    8,
    "ripe",
    "87.0.0.0/8"
  ],
  [
    1476395008,
    8,
    "ripe",
    "88.0.0.0/8"
  ],
  [
    1493172224,
    8,
    "ripe",
    "89.0.0.0/8"
  ],
  [
    1509949440,
    8,
    "ripe",
    "90.0.0.0/8"
  ],
  [
    1526726656,
    8,
    "ripe",
    "91.0.0.0/8"
  ],
  [
    1543503872,
    8,
    "ripe",
    "92.0.0.0/8"
  ],
  [
    1560281088,
    8,
    "ripe",
    "93.0.0.0/8"
  ],
  [
    1577058304,
    8,
    "ripe",
    "94.0.0.0/8"
  ],
  [
    1593835520,
    8,
    "ripe",
    "95.0.0.0/8"
  ],
  [
    1610612736,
    8,
    "arin",
    "96.0.0.0/8"
  ],
  [
    1627389952,
    8,
    "arin",
    "97.0.0.0/8"
  ],
  [
    1644167168,
    8,
    "arin",
    "98.0.0.0/8"
  ],
  [
    1660944384,
    8,
    "arin",
    "99.0.0.0/8"
  ],
  [
    1677721600,
    8,
    "arin",
    "100.0.0.0/8"
  ],
  [
    1694498816,
    8,
    "apnic",
    "101.0.0.0/8"
  ],
  [
    1711276032,
    8,
    "afrinic",
    "102.0.0.0/8"
  ],
  [
    1728053248,
    8,
    "apnic",
    "103.0.0.0/8"
  ],
  [
    1744830464,
    8,
    "arin",
    "104.0.0.0/8"
  ],
  [
    1761607680,
    8,
    "afrinic",
    "105.0.0.0/8"
  ],
  [
    1778384896,
    8,
    "apnic",
    "106.0.0.0/8"
  ],
  [
    1795162112,
    8,
    "arin",
    "107.0.0.0/8"
  ],
  [
    1811939328,
    8,
    "arin",
    "108.0.0.0/8"
  ],
  [
    1828716544,
    8,
    "ripe",
    "109.0.0.0/8"
  ],
  [
    1845493760,
    8,
    "apnic",
    "110.0.0.0/8"
  ],
  [
    1862270976,
    8,
    "apnic",
    "111.0.0.0/8"
  ],
  [
    1879048192,
    8,
    "apnic",
    "112.0.0.0/8"
  ],
  [
    1895825408,
    8,
    "apnic",
    "113.0.0.0/8"
  ],
  [
    1912602624,
    8,
    "apnic",
    "114.0.0.0/8"
  ],
  [
    1929379840,
    8,
    "apnic",
    "115.0.0.0/8"
  ],
  [
    1946157056,
    8,
    "apnic",
    "116.0.0.0/8"
  ],
  [
    1962934272,
    8,
    "apnic",
    "117.0.0.0/8"
  ],
  [
    1979711488,
    8,
    "apnic",
    "118.0.0.0/8"
  ],
  [
    1996488704,
    8,
    "apnic",
    "119.0.0.0/8"
  ],
  [
    2013265920,
    8,
    "apnic",
    "120.0.0.0/8"
  ],
  [
    2030043136,
    8,
    "apnic",
    "121.0.0.0/8"
  ],
  [
    2046820352,
    8,
    "apnic",
    "122.0.0.0/8"
  ],
  [
    2063597568,
    8,
    "apnic",
    "123.0.0.0/8"
  ],
  [
    2080374784,
    8,
    "apnic",
    "124.0.0.0/8"
  ],
  [
    2097152000,
    8,
    "apnic",
    "125.0.0.0/8"
  ],
  [
    2113929216,
    8,
    "apnic",
    "126.0.0.0/8"
  ],
  [
    2147483648,
    8,
    "arin",
    "128.0.0.0/8"
  ],
  [
    2164260864,
    8,
    "arin",
    "129.0.0.0/8"
  ],
  [
    2181038080,
    8,
    "arin",
    "130.0.0.0/8"
  ],
  [
    2197815296,
    8,
    "arin",
    "131.0.0.0/8"
  ],
  [
    2214592512,
    8,
    "arin",
    "132.0.0.0/8"
  ],
  [
    2231369728,
    8,
    "apnic",
    "133.0.0.0/8"
  ],
  [
    2248146944,
    8,
    "arin",
    "134.0.0.0/8"
  ],
  [
    2264924160,
    8,
    "arin",
    "135.0.0.0/8"
  ],
  [
    2281701376,
    8,
    "arin",
    "136.0.0.0/8"
  ],
  [
    2298478592,
    8,
    "arin",
    "137.0.0.0/8"
  ],
  [
    2315255808,
    8,
    "arin",
    "138.0.0.0/8"
  ],
  [
    2332033024,
    8,
    "arin",
    "139.0.0.0/8"
  ],
  [
    2348810240,
    8,
    "arin",
    "140.0.0.0/8"
  ],
  [
    2365587456,
    8,
    "ripe",
    "141.0.0.0/8"
  ],
  [
    2382364672,
    8,
    "arin",
    "142.0.0.0/8"
  ],
  [
    2399141888,
    8,
    "arin",
    "143.0.0.0/8"
  ],
  [
    2415919104,
    8,
    "arin",
    "144.0.0.0/8"
  ],
  [
    2432696320,
    8,
    "ripe",
    "145.0.0.0/8"
  ],
  [
    2449473536,
    8,
    "arin",
    "146.0.0.0/8"
  ],
  [
    2466250752,
    8,
    "arin",
    "147.0.0.0/8"
  ],
  [
    2483027968,
    8,
    "arin",
    "148.0.0.0/8"
  ],
  [
    2499805184,
    8,
    "arin",
    "149.0.0.0/8"
  ],
  [
    2516582400,
    8,
    "apnic",
    "150.0.0.0/8"
  ],
  [
    2533359616,
    8,
    "ripe",
    "151.0.0.0/8"
  ],
  [
    2550136832,
    8,
    "arin",
    "152.0.0.0/8"
  ],
  [
    2566914048,
    8,
    "apnic",
    "153.0.0.0/8"
  ],
  [
    2583691264,
    8,
    "afrinic",
    "154.0.0.0/8"
  ],
  [
    2600468480,
    8,
    "arin",
    "155.0.0.0/8"
  ],
  [
    2617245696,
    8,
    "arin",
    "156.0.0.0/8"
  ],
  [
    2634022912,
    8,
    "arin",
    "157.0.0.0/8"
  ],
  [
    2650800128,
    8,
    "arin",
    "158.0.0.0/8"
  ],
  [
    2667577344,
    8,
    "arin",
    "159.0.0.0/8"
  ],
  [
    2684354560,
    8,
    "arin",
    "160.0.0.0/8"
  ],
  [
    2701131776,
    8,
    "arin",
    "161.0.0.0/8"
  ],
  [
    2717908992,
    8,
    "arin",
    "162.0.0.0/8"
  ],
  [
    2734686208,
    8,
    "apnic",
    "163.0.0.0/8"
  ],
  [
    2751463424,
    8,
    "arin",
    "164.0.0.0/8"
  ],
  [
    2768240640,
    8,
    "arin",
    "165.0.0.0/8"
  ],
  [
    2785017856,
    8,
    "arin",
    "166.0.0.0/8"
  ],
  [
    2801795072,
    8,
    "arin",
    "167.0.0.0/8"
  ],
  [
    2818572288,
    8,
    "arin",
    "168.0.0.0/8"
  ],
  [
    2835349504,
    8,
    "arin",
    "169.0.0.0/8"
  ],
  [
    2852126720,
    8,
    "arin",
    "170.0.0.0/8"
  ],
  [
    2868903936,
    8,
    "apnic",
    "171.0.0.0/8"
  ],
  [
    2885681152,
    8,
    "arin",
    "172.0.0.0/8"
  ],
  [
    2902458368,
    8,
    "arin",
    "173.0.0.0/8"
  ],
  [
    2919235584,
    8,
    "arin",
    "174.0.0.0/8"
  ],
  [
    2936012800,
    8,
    "apnic",
    "175.0.0.0/8"
  ],
  [
    2952790016,
    8,
    "ripe",
    "176.0.0.0/8"
  ],
  [
    2969567232,
    8,
    "lacnic",
    "177.0.0.0/8"
  ],
  [
    2986344448,
    8,
    "ripe",
    "178.0.0.0/8"
  ],
  [
    3003121664,
    8,
    "lacnic",
    "179.0.0.0/8"
  ],
  [
    3019898880,
    8,
    "apnic",
    "180.0.0.0/8"
  ],
  [
    3036676096,
    8,
    "lacnic",
    "181.0.0.0/8"
  ],
  [
    3053453312,
    8,
    "apnic",
    "182.0.0.0/8"
  ],
  [
    3070230528,
    8,
    "apnic",
    "183.0.0.0/8"
  ],
  [
    3087007744,
    8,
    "arin",
    "184.0.0.0/8"
  ],
  [
    3103784960,
    8,
    "ripe",
    "185.0.0.0/8"
  ],
  [
    3120562176,
    8,
    "lacnic",
    "186.0.0.0/8"
  ],
  [
    3137339392,
    8,
    "lacnic",
    "187.0.0.0/8"
  ],
  [
    3154116608,
    8,
    "ripe",
    "188.0.0.0/8"
  ],
  [
    3170893824,
    8,
    "lacnic",
    "189.0.0.0/8"
  ],
  [
    3187671040,
    8,
    "lacnic",
    "190.0.0.0/8"
  ],
  [
    3204448256,
    8,
    "lacnic",
    "191.0.0.0/8"
  ],
  [
    3221225472,
    8,
    "arin",
    "192.0.0.0/8"
  ],
  [
    3238002688,
    8,
    "ripe",
    "193.0.0.0/8"
  ],
  [
    3254779904,
    8,
    "ripe",
    "194.0.0.0/8"
  ],
  [
    3271557120,
    8,
    "ripe",
    "195.0.0.0/8"
  ],
  [
    3288334336,
    8,
    "afrinic",
    "196.0.0.0/8"
  ],
  [
    3305111552,
    8,
    "afrinic",
    "197.0.0.0/8"
  ],
  [
    3321888768,
    8,
    "arin",
    "198.0.0.0/8"
  ],
  [
    3338665984,
    8,
    "arin",
    "199.0.0.0/8"
  ],
  [
    3355443200,
    8,
    "lacnic",
    "200.0.0.0/8"
  ],
  [
    3372220416,
    8,
    "lacnic",
    "201.0.0.0/8"
  ],
  [
    3388997632,
    8,
    "apnic",
    "202.0.0.0/8"
  ],
  [
    3405774848,
    8,
    "apnic",
    "203.0.0.0/8"
  ],
  [
    3422552064,
    8,
    "arin",
    "204.0.0.0/8"
  ],
  [
    3439329280,
    8,
    "arin",
    "205.0.0.0/8"
  ],
  [
    3456106496,
    8,
    "arin",
    "206.0.0.0/8"
  ],
  [
    3472883712,
    8,
    "arin",
    "207.0.0.0/8"
  ],
  [
    3489660928,
    8,
    "arin",
    "208.0.0.0/8"
  ],
  [
    3506438144,
    8,
    "arin",
    "209.0.0.0/8"
  ],
  [
    3523215360,
    8,
    "apnic",
    "210.0.0.0/8"
  ],
  [
    3539992576,
    8,
    "apnic",
    "211.0.0.0/8"
  ],
  [
    3556769792,
    8,
    "ripe",
    "212.0.0.0/8"
  ],
  [
    3573547008,
    8,
    "ripe",
    "213.0.0.0/8"
  ],
  [
    3590324224,
    8,
    "arin",
    "214.0.0.0/8"
  ],
  [
    3607101440,
    8,
    "arin",
    "215.0.0.0/8"
  ],
  [
    3623878656,
    8,
    "arin",
    "216.0.0.0/8"
  ],
  [
    3640655872,
    8,
    "ripe",
    "217.0.0.0/8"
  ],
  [
    3657433088,
    8,
    "apnic",
    "218.0.0.0/8"
  ],
  [
    3674210304,
    8,
    "apnic",
    "219.0.0.0/8"
  ],
  [
    3690987520,
    8,
    "apnic",
    "220.0.0.0/8"
  ],
  [
    3707764736,
    8,
    "apnic",
    "221.0.0.0/8"
  ],
  [
    3724541952,
    8,
    "apnic",
    "222.0.0.0/8"
  ],
  [
    3741319168,
    8,
    "apnic",
    "223.0.0.0/8"
  ]
];

export const RDAP_IPV6_ROUTES = [
  [0x20011200000000000000000000000000n, 23, "lacnic", "2001:1200::/23"],
  [0x20011800000000000000000000000000n, 23, "arin", "2001:1800::/23"],
  [0x20011a00000000000000000000000000n, 23, "ripe", "2001:1a00::/23"],
  [0x20010200000000000000000000000000n, 23, "apnic", "2001:200::/23"],
  [0x20010400000000000000000000000000n, 23, "arin", "2001:400::/23"],
  [0x20014000000000000000000000000000n, 23, "ripe", "2001:4000::/23"],
  [0x20014200000000000000000000000000n, 23, "afrinic", "2001:4200::/23"],
  [0x20014400000000000000000000000000n, 23, "apnic", "2001:4400::/23"],
  [0x20014600000000000000000000000000n, 23, "ripe", "2001:4600::/23"],
  [0x20014800000000000000000000000000n, 23, "arin", "2001:4800::/23"],
  [0x20014a00000000000000000000000000n, 23, "ripe", "2001:4a00::/23"],
  [0x20014c00000000000000000000000000n, 23, "ripe", "2001:4c00::/23"],
  [0x20010600000000000000000000000000n, 23, "ripe", "2001:600::/23"],
  [0x20010c00000000000000000000000000n, 23, "apnic", "2001:c00::/23"],
  [0x20010e00000000000000000000000000n, 23, "apnic", "2001:e00::/23"],
  [0x26100000000000000000000000000000n, 23, "arin", "2610::/23"],
  [0x26200000000000000000000000000000n, 23, "arin", "2620::/23"],
  [0x20011400000000000000000000000000n, 22, "ripe", "2001:1400::/22"],
  [0x20011c00000000000000000000000000n, 22, "ripe", "2001:1c00::/22"],
  [0x20010800000000000000000000000000n, 22, "ripe", "2001:800::/22"],
  [0x20015000000000000000000000000000n, 20, "ripe", "2001:5000::/20"],
  [0x2001a000000000000000000000000000n, 20, "apnic", "2001:a000::/20"],
  [0x2001b000000000000000000000000000n, 20, "apnic", "2001:b000::/20"],
  [0x20012000000000000000000000000000n, 19, "ripe", "2001:2000::/19"],
  [0x20018000000000000000000000000000n, 19, "apnic", "2001:8000::/19"],
  [0x20030000000000000000000000000000n, 18, "ripe", "2003::/18"],
  [0x24000000000000000000000000000000n, 12, "apnic", "2400::/12"],
  [0x24100000000000000000000000000000n, 12, "apnic", "2410::/12"],
  [0x26000000000000000000000000000000n, 12, "arin", "2600::/12"],
  [0x26300000000000000000000000000000n, 12, "arin", "2630::/12"],
  [0x28000000000000000000000000000000n, 12, "lacnic", "2800::/12"],
  [0x2a000000000000000000000000000000n, 12, "ripe", "2a00::/12"],
  [0x2a100000000000000000000000000000n, 12, "ripe", "2a10::/12"],
  [0x2c000000000000000000000000000000n, 12, "afrinic", "2c00::/12"],
];

function normalizeDnsName(raw) {
  return String(raw || '').trim().toLowerCase().replace(/\.+$/, '');
}

/**
 * Match domain suffix strictly on full DNS label boundaries (rejects substring spoofing).
 */
export function matchesDnsLabelSuffix(hostname, suffix) {
  const h = normalizeDnsName(hostname);
  const s = normalizeDnsName(suffix).replace(/^\.+/, '');
  if (!h || !s || /\s/.test(h) || /\s/.test(s)) return false;
  return h === s || h.endsWith(`.${s}`);
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeUpperText(raw) {
  return raw.toUpperCase().replace(/\s+/g, ' ').trim();
}

function matchesWholeBoundaryPhrase(text, phrase) {
  const haystack = normalizeUpperText(text);
  const needle = normalizeUpperText(phrase);
  if (!haystack || !needle) return false;
  const re = new RegExp(`(?:^|[^A-Z0-9])${escapeRegex(needle)}(?:$|[^A-Z0-9])`);
  return re.test(haystack);
}

function matchCuratedOrgList(orgName, listType, entries) {
  if (!orgName || typeof orgName !== 'string' || !orgName.trim()) return null;
  for (const entry of entries) {
    if (entry.excludePatterns?.some((ex) => matchesWholeBoundaryPhrase(orgName, ex))) {
      continue;
    }
    if (entry.patterns.some((pat) => matchesWholeBoundaryPhrase(orgName, pat))) {
      return {
        list: listType,
        entry: entry.canonicalName,
        source: entry.source,
      };
    }
  }
  return null;
}

export function matchCuratedCloudHostingOrg(orgName) {
  return matchCuratedOrgList(orgName, 'cloud_hosting', CURATED_CLOUD_HOSTING_ORGS);
}

export function matchCuratedIpLeasingOrg(orgName) {
  return matchCuratedOrgList(orgName, 'ip_leasing', CURATED_IP_LEASING_ORGS);
}

export function matchCuratedRegistryOrg(orgName) {
  return matchCuratedCloudHostingOrg(orgName) ?? matchCuratedIpLeasingOrg(orgName);
}

const LEGAL_SUFFIX_RE =
  /(?:^|\s)(?:incorporated|corporation|communications|telecomunicaciones|limited|company|pjsc|gmbh|corp|inc|llc|l l c|ltd|plc|sas|pte|jsc|ag|sa|s a|bv|b v|nv|co|lp|llp|ab|oy|as|a s|kk)$/;

export function normalizeOrgNameForComparison(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let s = raw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' & ')
    .replace(/[.,/\\()[\]{}"'`\-_:;]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  for (let i = 0; i < 4; i++) {
    const next = s.replace(LEGAL_SUFFIX_RE, '').trim();
    if (next === s || !next) break;
    s = next;
  }
  return s;
}

const NORMALIZED_ALIAS_GROUPS = CURATED_ISP_ORG_ALIASES.map((group) => ({
  group,
  normalizedAliases: Array.from(
    new Set(
      group.aliases
        .map((a) => normalizeOrgNameForComparison(a))
        .filter(Boolean),
    ),
  ),
}));

function matchAliasGroup(normOrg) {
  if (!normOrg) return null;
  for (const item of NORMALIZED_ALIAS_GROUPS) {
    if (item.normalizedAliases.includes(normOrg)) {
      return item.group;
    }
  }
  return null;
}

export function areSameIspOrg(asnOrg, registrantOrg) {
  const normAsn = normalizeOrgNameForComparison(asnOrg);
  const normReg = normalizeOrgNameForComparison(registrantOrg);
  if (!normAsn || !normReg) {
    return { matched: false, via: null };
  }

  const asnGroup = matchAliasGroup(normAsn);
  const regGroup = matchAliasGroup(normReg);
  if (asnGroup && regGroup && asnGroup.id === regGroup.id) {
    return {
      matched: true,
      via: 'alias_table',
      canonicalName: asnGroup.canonicalName,
      source: asnGroup.source,
    };
  }

  if (normAsn === normReg) {
    return {
      matched: true,
      via: 'normalized_exact',
    };
  }

  return { matched: false, via: null };
}

function collectKeywordHits(text, specs) {
  const hits = [];
  for (const spec of specs) {
    if (matchesWholeBoundaryPhrase(text, spec.keyword) && !hits.includes(spec.keyword)) {
      hits.push(spec.keyword);
    }
  }
  return hits;
}

export function extractRegistryKeywordTags(...texts) {
  const combined = texts
    .filter((t) => typeof t === 'string' && t.trim().length > 0)
    .join(' ');
  if (!combined) {
    return { hosting: [], access: [], static: [] };
  }
  return {
    hosting: collectKeywordHits(combined, CURATED_HOSTING_KEYWORDS),
    access: collectKeywordHits(combined, CURATED_ACCESS_KEYWORDS),
    static: collectKeywordHits(combined, CURATED_STATIC_KEYWORDS),
  };
}

export function mergeRegistryKeywordTags(...tagSets) {
  const hosting = new Set();
  const access = new Set();
  const staticSet = new Set();
  for (const t of tagSets) {
    if (!t) continue;
    for (const k of t.hosting ?? []) if (k) hosting.add(k);
    for (const k of t.access ?? []) if (k) access.add(k);
    for (const k of t.static ?? []) if (k) staticSet.add(k);
  }
  return {
    hosting: [...hosting],
    access: [...access],
    static: [...staticSet],
  };
}

export function matchCuratedHostingPtrSuffix(hostname) {
  if (!hostname || typeof hostname !== 'string' || !hostname.trim()) return null;
  for (const item of CURATED_HOSTING_PTR_SUFFIXES) {
    if (matchesDnsLabelSuffix(hostname, item.suffix)) {
      return item;
    }
  }
  return null;
}

export function buildOfficialRegistryUrl(registry, ip) {
  const trimmed = typeof ip === 'string' ? ip.trim() : '';
  const encoded = trimmed ? encodeURIComponent(trimmed) : '';
  switch (registry) {
    case 'arin':
      return encoded
        ? `https://search.arin.net/rdap/?query=${encoded}`
        : 'https://search.arin.net/rdap/';
    case 'ripe':
      return encoded
        ? `https://apps.db.ripe.net/db-web-ui/query?searchtext=${encoded}`
        : 'https://apps.db.ripe.net/db-web-ui/query';
    case 'apnic':
      return encoded
        ? `https://wq.apnic.net/static/search.html?query=${encoded}`
        : 'https://wq.apnic.net/static/search.html';
    case 'lacnic':
      return encoded
        ? `https://rdap.lacnic.net/rdap/ip/${encoded}`
        : 'https://query.milacnic.lacnic.net/';
    case 'afrinic':
      return encoded
        ? `https://afrinic.net/whois?searchtext=${encoded}`
        : 'https://afrinic.net/whois';
    case 'registro_br':
      return encoded
        ? `https://rdap.registro.br/ip/${encoded}`
        : 'https://registro.br/tecnologia/ferramentas/whois/';
    default:
      return 'https://ipqc.cc/methodology';
  }
}

export function buildAllOfficialRegistryUrls(ip) {
  return {
    arin: buildOfficialRegistryUrl('arin', ip),
    ripe: buildOfficialRegistryUrl('ripe', ip),
    apnic: buildOfficialRegistryUrl('apnic', ip),
    lacnic: buildOfficialRegistryUrl('lacnic', ip),
    afrinic: buildOfficialRegistryUrl('afrinic', ip),
    registro_br: buildOfficialRegistryUrl('registro_br', ip),
  };
}

export function buildRdapIpQueryUrl(baseUrl, ip) {
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${normalizedBase}ip/${encodeURIComponent(ip.trim())}`;
}

const IPV4_RE = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function parseIpv4Int(raw) {
  const m = IPV4_RE.exec(raw);
  if (!m) return null;
  for (let i = 1; i <= 4; i++) {
    if (m[i].length > 1 && m[i].startsWith('0')) return null;
  }
  const a = Number(m[1]);
  const b = Number(m[2]);
  const c = Number(m[3]);
  const d = Number(m[4]);
  if (a > 255 || b > 255 || c > 255 || d > 255) return null;
  return (((a << 24) >>> 0) + (b << 16) + (c << 8) + d) >>> 0;
}

function intToIpv4(n) {
  const u = n >>> 0;
  return `${(u >>> 24) & 255}.${(u >>> 16) & 255}.${(u >>> 8) & 255}.${u & 255}`;
}

export function isNonRoutableIpv4Int(u) {
  const a = (u >>> 24) & 255;
  const b = (u >>> 16) & 255;
  const c = (u >>> 8) & 255;
  if (a === 0) return true;
  if (a === 10) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 0 && c === 0) return true;
  if (a === 192 && b === 0 && c === 2) return true;
  if (a === 192 && b === 88 && c === 99) return true;
  if (a === 192 && b === 168) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a === 198 && b === 51 && c === 100) return true;
  if (a === 203 && b === 0 && c === 113) return true;
  if (a >= 224) return true;
  return false;
}

function parseIpv6BigInt(raw) {
  let s = raw.trim().toLowerCase();
  if (s.startsWith('[') && s.endsWith(']')) s = s.slice(1, -1);
  const zoneIdx = s.indexOf('%');
  if (zoneIdx !== -1) s = s.slice(0, zoneIdx);
  if (!s.includes(':')) return null;

  if (s.includes('.')) {
    const lastColon = s.lastIndexOf(':');
    const v4Int = parseIpv4Int(s.slice(lastColon + 1));
    if (v4Int === null) return null;
    const hi16 = ((v4Int >>> 16) & 0xffff).toString(16);
    const lo16 = (v4Int & 0xffff).toString(16);
    s = `${s.slice(0, lastColon)}:${hi16}:${lo16}`;
  }

  const parts = s.split('::');
  if (parts.length > 2) return null;
  const left = parts[0] ? parts[0].split(':') : [];
  const right = parts.length === 2 && parts[1] ? parts[1].split(':') : [];
  const total = left.length + right.length;
  if (parts.length === 1 && total !== 8) return null;
  if (parts.length === 2 && total > 7) return null;

  const missing = parts.length === 2 ? 8 - total : 0;
  const groups = [
    ...left,
    ...Array.from({ length: missing }, () => '0'),
    ...right,
  ];
  if (groups.length !== 8) return null;

  let val = 0n;
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    val = (val << 16n) | BigInt(Number.parseInt(g, 16));
  }
  return val;
}

export function isNonRoutableIpv6BigInt(val) {
  if (val === 0n || val === 1n) return true;
  const first16 = Number((val >> 112n) & 0xffffn);
  const second16 = Number((val >> 96n) & 0xffffn);
  if ((first16 & 0xfe00) === 0xfc00) return true;
  if ((first16 & 0xffc0) === 0xfe80) return true;
  if ((first16 & 0xffc0) === 0xfec0) return true;
  if ((first16 & 0xff00) === 0xff00) return true;
  if (first16 === 0x2001 && second16 === 0x0db8) return true;
  if (first16 === 0x0100 && second16 === 0x0000 && (val >> 64n) === 0x0100000000000000n) {
    return true;
  }
  return false;
}

export function isPrivateOrReservedIp(ip) {
  if (!ip || typeof ip !== 'string') return false;
  const trimmed = ip.trim();
  const v4 = parseIpv4Int(trimmed);
  if (v4 !== null) return isNonRoutableIpv4Int(v4);
  const v6 = parseIpv6BigInt(trimmed);
  if (v6 !== null) {
    if ((v6 >> 32n) === 0xffffn) {
      return isNonRoutableIpv4Int(Number(v6 & 0xffffffffn) >>> 0);
    }
    return isNonRoutableIpv6BigInt(v6);
  }
  return false;
}

function resolveIpv4(ipInt, displayIp) {
  if (isNonRoutableIpv4Int(ipInt)) return null;
  let best = null;
  for (let i = 0; i < RDAP_IPV4_ROUTES.length; i++) {
    const route = RDAP_IPV4_ROUTES[i];
    const prefixLen = route[1];
    if (best && prefixLen <= best[1]) break;
    const matched =
      prefixLen === 0
        ? true
        : ((ipInt ^ route[0]) >>> (32 - prefixLen)) === 0;
    if (matched) {
      best = route;
      break;
    }
  }
  if (!best) return null;
  const registry = best[2];
  return {
    registry,
    rdapBaseUrls: [...RDAP_REGISTRY_BASE_URLS[registry]],
    officialUrl: buildOfficialRegistryUrl(registry, displayIp),
    matchedPrefix: best[3],
    prefixLength: best[1],
  };
}

function resolveIpv6(val, displayIp) {
  if (isNonRoutableIpv6BigInt(val)) return null;
  let best = null;
  for (let i = 0; i < RDAP_IPV6_ROUTES.length; i++) {
    const route = RDAP_IPV6_ROUTES[i];
    const prefixLen = route[1];
    if (best && prefixLen <= best[1]) break;
    const shift = BigInt(128 - prefixLen);
    const matched = prefixLen === 0 ? true : (val >> shift) === (route[0] >> shift);
    if (matched) {
      best = route;
      break;
    }
  }
  if (!best) return null;
  const registry = best[2];
  return {
    registry,
    rdapBaseUrls: [...RDAP_REGISTRY_BASE_URLS[registry]],
    officialUrl: buildOfficialRegistryUrl(registry, displayIp),
    matchedPrefix: best[3],
    prefixLength: best[1],
  };
}

export function resolveRdapRegistry(ip) {
  if (!ip || typeof ip !== 'string') return null;
  const trimmed = ip.trim();
  if (!trimmed || trimmed.length > 64) return null;

  const v4Int = parseIpv4Int(trimmed);
  if (v4Int !== null) {
    return resolveIpv4(v4Int, intToIpv4(v4Int));
  }

  const v6Val = parseIpv6BigInt(trimmed);
  if (v6Val === null) return null;

  if ((v6Val >> 32n) === 0xffffn) {
    const unwrapped = Number(v6Val & 0xffffffffn) >>> 0;
    return resolveIpv4(unwrapped, intToIpv4(unwrapped));
  }

  return resolveIpv6(v6Val, trimmed);
}
