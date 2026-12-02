# AiGri Scheme Desk

A free, public check of Indian agri-infrastructure scheme eligibility, support and technical norms, for use **before** a Detailed Project Report.

It is not the paid DPR engagement. [AiGri Works](https://www.aigriworks.com) prepares bankable DPRs separately. This desk only reads published guidelines, shows the arithmetic, and refuses to invent a number when a guideline does not state one.

**Author:** Dr. Y. Dileepsean, agri and food process engineer, AiGri Works — [www.aigriworks.com](https://www.aigriworks.com)

The interface is English and Telugu. Every norm lives in [`src/data/norms.json`](src/data/norms.json) with a source URL, a last-verified date, and a status: `verified`, `model-scheme`, `historical`, or `unverified`.

![Home, six schemes](docs/screenshots/home.png)

![AIF interest-subvention check](docs/screenshots/aif-calculator.png)

![Warehouse norms, including a row that stays unverified](docs/screenshots/warehouse-norms.png)

![Telugu](docs/screenshots/telugu.png)

## What you can check

| Scheme | What the desk calculates | What it will not invent |
| --- | --- | --- |
| [AIF](https://agriinfra.dac.gov.in/Home) | 3% interest subvention on up to ₹2 crore for 7 years, 10% promoter minimum | CGTMSE coverage percent; whether new sanctions continued after FY 2025-26 |
| [PMFME](https://www.mofpi.gov.in/schemes/pmfme) | 35% credit-linked subsidy, civil-work cap, ₹10 lakh / ₹3 crore ceilings, SHG seed capital | Current MSME rupee thresholds; Annexure-I product list; subsidy release timing |
| [AHIDF](https://www.dahd.gov.in/offerings/schemes-and-services/details/animal-husbandry-infrastructure-development-fund-ahidf-cTM1UTMtQWa) | 3% for 8 years on a term loan up to 90% | Margin above that 10%; whether sanctions continued after 2025-26 |
| [MIDH](https://nhb.gov.in/writereaddata/MIDH_Guidelines.pdf) | April 2025 cost norms and 35/50 assistance, including ₹9,600 and ₹12,000 per MT | A separate scheme named AIDH. The April 2025 guidelines use the name MIDH |
| [PM-KUSUM](https://pmkusum.mnre.gov.in/) | 30/50 percent CFA from a benchmark you type; Component A DISCOM incentive; both feeder CFA statements | A stored rupee-per-HP pump price |
| NABARD / AMI godowns | 2024 cost norms of ₹6,000, ₹7,000 and ₹8,000 per MT, and model-scheme dimensions | Plinth and height difference between a grain godown with a truck dock and without one; a NABARD-only cold-store ₹/MT apart from MIDH |

Pick a scheme and a project type. Tick the eligibility points, run the calculator, read the norms, and download a Markdown checklist (in the language on screen) or an English PDF.

## Disclaimer

Figures are a reading of public guidelines on the date stored against each row (the dataset was reviewed on **2 December 2026**). They are not a sanction, a bank appraisal, or a Detailed Project Report. Banks, NABARD and the departments release support on their own claim formats. A row marked **Verify with latest guideline** has no number on purpose. Do not fill that gap from memory or from a consultancy blog. Scheme windows in the source documents (AIF disbursement through FY 2025-26, AHIDF till 2025-26, PM-KUSUM and AMI till March 2026) may have been extended; those extensions were not verified.

Calculators use an indicative straight-line principal schedule. They are a desk check, not the bank’s day-count.

## Data sources

| Document | Used for |
| --- | --- |
| [AIF Revised Scheme Guidelines, September 2024](https://static.investindia.gov.in/s3fs-public/2024-12/finalschemeguidelinesaif.pdf) | Subvention, ₹2 crore cap, 7-year facility, 10% promoter contribution, eligible activities |
| [MANAGE AIF brochure](https://www.manage.gov.in/aif/AIF%20Brochure.pdf) | 9% lending cap (MCLR + 100 basis points) on the subvented portion. The September 2024 text says the cap is circulated after consultation with lenders |
| [AIF portal](https://agriinfra.dac.gov.in/Home) and [circulars](https://agriinfra.dac.gov.in/Home/Circulars) | Live rates and the guarantee-tenure circular. Coverage percent not extracted |
| [MoFPI PMFME page](https://www.mofpi.gov.in/schemes/pmfme) | 35%, ceilings, 30% civil cap, 10% contribution, seed capital including ₹4 lakh per SHG |
| [PMFME guidelines, 29 June 2020](https://pmfme.mofpi.gov.in/pmfme/assets/PDF/Scheme%20Guidelines/SchemeGuidelines-English.pdf) and the [18 May 2022 modification](https://pmfme.mofpi.gov.in/newsletters/docs/OM-Modification%20in%20the%20guidelines%20of%20Individual%20Micro%20Enterprises%20and%20Group%20category%20components%20of%20PMFME.pdf) | Age 18, no minimum education, documents, Annexure-I (not transcribed) |
| [AHIDF lender SOP, 2 November 2022](https://www.dahd.gov.in/static/uploads/2025/07/0e2606409483456d544b6f45ce33541f.pdf), [March 2024 addendum](https://www.dahd.gov.in/static/uploads/2026/10/98009d8bd16b5a19fe8894a8b4ba8641.pdf), [FAQ](https://www.dahd.gov.in/static/uploads/2025/07/f2a93a472b4c4f13bc0364f1863ae584.pdf) | 3%, 8 years, 90% loan, 10-year repayment, 25% NABSanrakshan cover |
| [MIDH Operational Guidelines, April 2025](https://nhb.gov.in/writereaddata/MIDH_Guidelines.pdf) | Cost norms and assistance percents; 3.4 m³ = 1 MT |
| [NHB Engineering Guidelines 2025](https://nhb.gov.in/guideline/ENGINEERINGGUIDELINES2025.pdf) | Integrated pack-house size and the 1.06 m dock |
| [PM-KUSUM guidelines, 17 January 2024](https://cdnbbsr.s3waas.gov.in/s3716e1b8c6cd17b771da77391355749f3/uploads/2024/01/20240118413909461.pdf) | Components, 30/50 CFA, Component A incentive |
| [MNRE clarification on Component C feeder solarisation](https://cdnbbsr.s3waas.gov.in/s3716e1b8c6cd17b771da77391355749f3/uploads/2024/01/202401302036265386.pdf) | ₹1.05 crore/MW and ₹1.75 crore/MW until MNRE updates them |
| [NABARD Circular 314, 20 December 2024](https://www.nabard.org/auth/writereaddata/tender/2312243605Cir_314_E.pdf) and [PIB](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2237650) | Godown cost norms and the PACS rate of 33.33% |
| [AMI operational guidelines, 22 October 2018](https://slbcgujarat.in/wp-content/uploads/2018/12/AMI-Guidelines-wef-22.10.18-to-banks.pdf) | Non-PACS subsidy pattern and the 1,000 MT cold-store cross-reference to MIDH. Detailed post-2024 guidelines were still “to be issued” in that circular |
| [NABARD rural-godown model scheme](https://agritech.tnau.ac.in/banking/nabard_pdf/Farm%20mechanization/1.Model_scheme_on_construction_of_Rural_Godown.pdf) (TNAU Agritech host) | Road-fed plinth about 80 cm, tie height 5.60 m, platform 2.45 m, stack 9.15 × 6.10 × 4.57 m. The ₹2,800/MT outlay in that scheme is marked historical |

## Norms that remain unverified

These rows are in the dataset with status `unverified`. The screen prints **Verify with latest guideline** and stores no number.

- CGTMSE coverage percent and the full guarantee tenure under AIF
- Whether new AIF sanctions continued after FY 2025-26
- AIF warehouse dimensions (the financing guideline does not publish them)
- MSME investment and turnover ceilings as applied by PMFME
- PMFME Annexure-I list of ineligible activities (open the 18 May 2022 OM)
- When the PMFME credit-linked subsidy is released to the bank
- AHIDF promoter margin above the 10% implied by a 90% loan
- Whether new AHIDF sanctions continued after 2025-26
- Whether a scheme titled AIDH exists apart from MIDH
- Current PM-KUSUM benchmark cost per HP
- Whether PM-KUSUM remained open after March 2026
- Overall rupee ceiling on AMI storage subsidy after the 2024 revision
- Whether new AMI sanctions continued after 31 March 2026
- Plinth and clear-height difference for the same grain warehouse with a truck-loading dock and without one
- Rail-fed godown height and platform width
- Storage capacity per square metre or cubic metre
- A NABARD cold-store ₹/MT separate from the MIDH rates
- AMI subsidy percent for a standalone cold store under paragraph 9.2

Model-scheme dimensions (80 cm plinth, 5.60 m height, 2.45 m platform) are shown with their own badge. They are published figures, not a current subsidy circular, and they are not a with-dock versus without-dock comparison. The NHB pack-house dock of about 1.06 m is recorded under MIDH because it is a different building.

## Run and deploy

```bash
npm install
npm test
npm run dev
npm run build
```

The build is a static `dist/` folder (`base: "./"`), so the same output works on Vercel and GitHub Pages. `vercel.json` sets the build command and output directory. For GitHub Pages, publish `dist` from the `gh-pages` branch or a Pages workflow. There is no server and no account.

## Roadmap

- Watch the AIF, PMFME, AHIDF, MIDH, PM-KUSUM and AMI portals for extensions past the dates in the 2024–25 guidelines
- Transcribe PMFME Annexure-I once it is copied from the OM in full
- Add the post-2024 AMI detailed guidelines when DA&FW issues them, including the rupee ceiling and paragraph 9.2
- Add a CWC or FCI drawing that actually states the with-dock and without-dock plinths, if one is published
- State top-up subsidies, which this desk does not mix into the central percent
- Telugu text inside the generated PDF (Markdown and print already keep Telugu)
- The rest of AIF Table 1, crop by crop

## Licence

[MIT](LICENSE). Copyright 2026 Dr. Y. Dileepsean and AiGri Works.
