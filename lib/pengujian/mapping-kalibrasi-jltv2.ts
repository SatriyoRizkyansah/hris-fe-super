export type CalibrationMappingReference = { bidang: string; alat: string; rentangUkur: string; peralatanStandar: string; acuanMetode: string };

// Read-only reference snapshot from the JLTv2 Mapping Kalibrasi export (18 Dec 2026).
export const calibrationMappingReferences: CalibrationMappingReference[] = [
  {
    "bidang": "Massa",
    "alat": "Anak Timbangan E2",
    "rentangUkur": "0,002 g 0,005 g 0,010 g 0,020 g 0,050 g 0,100 g 0,200 g 0,500 g 1 g 2 g 5 g 10 g 20 g 50 g 100 g 200 g 500 g 1 kg 2 kg 5 kg 10 kg",
    "peralatanStandar": "Std.Massa kelas E1 1 mg – 10 kg dan Timbangan Analitik",
    "acuanMetode": "Edwin C. Morris and Kitty M. K. Fren, 2002 “The Calibration of Weights and Balance” OIML R 111-1:2004 ; “Weight of Classes E1,E2,F1,F2,M1,M1-2,M2, M2-3, and M4” ISO TAG 4/WG 1992: Guide to Expression Uncertainty in measurement CSIRO Nasional Measument Laboratorium, Division of Applied Physics – West"
  },
  {
    "bidang": "Massa",
    "alat": "Timbangan Analitik",
    "rentangUkur": "0 g ~ 2 g 2 g ~ 20 g 20 g ~ 200 g 200 g ~ 500 g 500 g ~ 2 kg 2 kg ~ 10 kg",
    "peralatanStandar": "Std. Massa kelas E2 1 mg ~2 kg",
    "acuanMetode": "Edwin C. Morris and Kitty M. K. Fren, 2002 “The Calibration of Weights and Balance” ISO TAG 4/WG 1992: Guide to Expression Uncertainty inmeasurement OIML R 111-1:2004 ; “Weight of Classes E1,E2,F1,F2,M1,M1-2,M2, M2-3, 0M4”"
  },
  {
    "bidang": "Volume",
    "alat": "POVA (PISTON-OPERATED VOLUMETRIC APPARATUS) (Micropipette, Dispenser)",
    "rentangUkur": "10 µL ~100 µL 100 µL ~1000 µL",
    "peralatanStandar": "Timbangan Elektronik",
    "acuanMetode": "IS/ISO 4787:2010, Laboratory glassware - Volumetric instruments - Methods for testing of capacity and for use JCGM 100:2008, Evaluation of measurement data - Guide to the expression of uncertainty in measurement ISO/FDIS 8655:2002 Part 2: Piston pipettes, Part 6: Gravimetric methods for the determination of measurement error AS 2849-1986,Density of Water Australian Standard 2164 - 2003, Laboratory glassware-One-mark volumetric flask. British Standard 733 Part 2-1987, Pyknometers. Methods for calibration and use of pyknometers. Australian Standard : AS 2167-1996, Graduated straight pipettes Australian Standard : AS 2165-1996, Laboratory glassware-Burettes. Australian Standard : AS 2166-1995, One-mark pipettes."
  },
  {
    "bidang": "Volume",
    "alat": "Buret",
    "rentangUkur": "2 mL 5 mL 10 mL 20 mL 50 mL 100 mL 200 mL",
    "peralatanStandar": "Timbangan Elektronik",
    "acuanMetode": "IS/ISO 4787:2010, Laboratory glassware - Volumetric instruments - Methods for testing of capacity and for use JCGM 100:2008, Evaluation of measurement data - Guide to the expression of uncertainty in measurement ISO/FDIS 8655:2002 Part 2: Piston pipettes, Part 6: Gravimetric methods for the determination of measurement error AS 2849-1986,Density of Water Australian Standard 2164 - 2003, Laboratory glassware-One-mark volumetric flask. British Standard 733 Part 2-1987, Pyknometers. Methods for calibration and use of pyknometers. Australian Standard : AS 2167-1996, Graduated straight pipettes Australian Standard : AS 2165-1996, Laboratory glassware-Burettes. Australian Standard : AS 2166-1995, One-mark pipettes."
  },
  {
    "bidang": "Volume",
    "alat": "Pipet Volume",
    "rentangUkur": "1 mL 2 mL 5 mL 10 mL 20 mL 25 mL 50 mL 100 mL",
    "peralatanStandar": "Timbangan Elektronik",
    "acuanMetode": "IS/ISO 4787:2010, Laboratory glassware - Volumetric instruments - Methods for testing of capacity and for use JCGM 100:2008, Evaluation of measurement data - Guide to the expression of uncertainty in measurement ISO/FDIS 8655:2002 Part 2: Piston pipettes, Part 6: Gravimetric methods for the determination of measurement error AS 2849-1986,Density of Water Australian Standard 2164 - 2003, Laboratory glassware-One-mark volumetric flask. British Standard 733 Part 2-1987, Pyknometers. Methods for calibration and use of pyknometers. Australian Standard : AS 2167-1996, Graduated straight pipettes Australian Standard : AS 2165-1996, Laboratory glassware-Burettes. Australian Standard : AS 2166-1995, One-mark pipettes."
  },
  {
    "bidang": "Volume",
    "alat": "Labu Ukur",
    "rentangUkur": "10 mL 20 mL 25 mL 50 mL 100 mL 200 mL 250 mL 500 mL 2000 mL",
    "peralatanStandar": "Timbangan Elektronik",
    "acuanMetode": "IS/ISO 4787:2010, Laboratory glassware - Volumetric instruments - Methods for testing of capacity and for use JCGM 100:2008, Evaluation of measurement data - Guide to the expression of uncertainty in measurement ISO/FDIS 8655:2002 Part 2: Piston pipettes, Part 6: Gravimetric methods for the determination of measurement error AS 2849-1986,Density of Water Australian Standard 2164 - 2003, Laboratory glassware-One-mark volumetric flask. British Standard 733 Part 2-1987, Pyknometers. Methods for calibration and use of pyknometers. Australian Standard : AS 2167-1996, Graduated straight pipettes Australian Standard : AS 2165-1996, Laboratory glassware-Burettes. Australian Standard : AS 2166-1995, One-mark pipettes."
  },
  {
    "bidang": "Volume",
    "alat": "Gelas Ukur",
    "rentangUkur": "5 mL 10 mL 25 mL 50 mL 100 mL 250 mL 500 mL 1000 mL",
    "peralatanStandar": "Timbangan Elektronik",
    "acuanMetode": "IS/ISO 4787:2010, Laboratory glassware - Volumetric instruments - Methods for testing of capacity and for use JCGM 100:2008, Evaluation of measurement data - Guide to the expression of uncertainty in measurement ISO/FDIS 8655:2002 Part 2: Piston pipettes, Part 6: Gravimetric methods for the determination of measurement error AS 2849-1986,Density of Water Australian Standard 2164 - 2003, Laboratory glassware-One-mark volumetric flask. British Standard 733 Part 2-1987, Pyknometers. Methods for calibration and use of pyknometers. Australian Standard : AS 2167-1996, Graduated straight pipettes Australian Standard : AS 2165-1996, Laboratory glassware-Burettes. Australian Standard : AS 2166-1995, One-mark pipettes."
  },
  {
    "bidang": "Volume",
    "alat": "Pipet Ukur",
    "rentangUkur": "0,1 mL 0,2 mL 0,5 mL 1 mL 2 mL 5 mL 10 mL",
    "peralatanStandar": "Timbangan Elektronik",
    "acuanMetode": "IS/ISO 4787:2010, Laboratory glassware - Volumetric instruments - Methods for testing of capacity and for use JCGM 100:2008, Evaluation of measurement data - Guide to the expression of uncertainty in measurement ISO/FDIS 8655:2002 Part 2: Piston pipettes, Part 6: Gravimetric methods for the determination of measurement error AS 2849-1986,Density of Water Australian Standard 2164 - 2003, Laboratory glassware-One-mark volumetric flask. British Standard 733 Part 2-1987, Pyknometers. Methods for calibration and use of pyknometers. Australian Standard : AS 2167-1996, Graduated straight pipettes Australian Standard : AS 2165-1996, Laboratory glassware-Burettes. Australian Standard : AS 2166-1995, One-mark pipettes."
  },
  {
    "bidang": "Volume",
    "alat": "Centrifuge Tube",
    "rentangUkur": "0,25 mL 1 mL 10 mL 25 mL 50 mL 100 mL",
    "peralatanStandar": "Timbangan Elektronik",
    "acuanMetode": "IS/ISO 4787:2010, Laboratory glassware - Volumetric instruments - Methods for testing of capacity and for use JCGM 100:2008, Evaluation of measurement data - Guide to the expression of uncertainty in measurement ISO/FDIS 8655:2002 Part 2: Piston pipettes, Part 6: Gravimetric methods for the determination of measurement error AS 2849-1986,Density of Water Australian Standard 2164 - 2003, Laboratory glassware-One-mark volumetric flask. British Standard 733 Part 2-1987, Pyknometers. Methods for calibration and use of pyknometers. Australian Standard : AS 2167-1996, Graduated straight pipettes Australian Standard : AS 2165-1996, Laboratory glassware-Burettes. Australian Standard : AS 2166-1995, One-mark pipettes."
  },
  {
    "bidang": "Tekanan",
    "alat": "Pressure Gauge",
    "rentangUkur": "0 psi ~ 15 psi 0 psi ~ 23 psi 0 psi ~ 200psi 0 psi ~ 1000psi 0 psi ~ 1500 psi 0 psi ~ 3500 psi 0 psi ~ 10000 psi 0 psi ~ 16000 psi",
    "peralatanStandar": "Test Gauge, Digital Manometer",
    "acuanMetode": "BS EN 837-1, 1998 ISO TAG 4/WG 1992: Guide to Expression Uncertainty in measurement"
  },
  {
    "bidang": "Tekanan",
    "alat": "Test Gauge",
    "rentangUkur": "0 psi ~ 60 psi 0 psi ~100 psi 0 psi ~200 psi 0 psi ~500 psi 0 psi ~2000 psi 0 psi ~ 4000 psi 0 psi ~ 10000 psi 0 psi ~ 16000 psi",
    "peralatanStandar": "Dead Weight Tester (DWT)",
    "acuanMetode": "BS EN 837-1, 1998 ISO TAG 4/WG 1992: Guide to Expression Uncertainty in measurement"
  },
  {
    "bidang": "Suhu",
    "alat": "Termometer Gelas (Liquid in Glass Thermometer)",
    "rentangUkur": "-30 ~ 0°C 0 ~ 260°C",
    "peralatanStandar": "Termometer Digital Standar (PRT) dan Penangas kalibrasi",
    "acuanMetode": "ASTM E77-07, Standard Test Method for Inspection and Verification of Thermometers JGCM 100:2008, Evaluation of Measurement Data – Guide to the Expression of Uncertainty Measurement"
  },
  {
    "bidang": "Suhu",
    "alat": "Temperatur Enklosur Water Bath Oil Bath Incubator Oven Furnace",
    "rentangUkur": "10 ~ 100 °C 0 ~ 260 °C Ambient ~ 45 °C Ambient ~ 345 °C 100 ~ 1000°C",
    "peralatanStandar": "Digital Scanning Thermometer",
    "acuanMetode": "AS 2853 ; 1986, Enklosure-Temperature-Controlled-Performance Testing and Grading JGCM 100:2008, Evaluation of Measurement Data – Guide to the Expression of Uncertainty Measurements."
  },
  {
    "bidang": "Suhu",
    "alat": "Sensor Temperatur dengan Unit Display",
    "rentangUkur": "-30 ~ 0° C 0 ~ 250°C 300 ~ 400°C",
    "peralatanStandar": "Termometer Digital 850C (PRT), Res.0.001",
    "acuanMetode": "JIS Z8710-1993 : Temperature Measurement – General Requirement JGCM 100:2008, Evaluation of Measurement Data – Guide to the Expression of Uncertainty Measurements."
  }
];
