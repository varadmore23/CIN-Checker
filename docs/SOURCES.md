# Where the preview data comes from

`source` in each record of `data/sample.json` says where it was read. 24,845 records on 1 January 2027:

| `source` | Records | What it is |
|---|---|---|
| MCA registrations | 22,479 | Companies and LLPs registered since 2016, from [India Data Portal, Company Registrations](https://ckan.indiadataportal.com/dataset/company-registrations) |
| MCA CSR reports | 194 | Listed companies that reported CSR spending from 2014 to 2020, from [India Data Portal, CSR](https://ckan.indiadataportal.com/dataset/corporate-social-responsibility-csr) |
| IncorpX | 2,138 | Listed companies |
| Company filings | 25 | Large companies missing from IncorpX, and the renamed Tata Motors Passenger Vehicles |
| Republished register | 9 | Read one by one |

## India Data Portal

Published under the [Open Data Commons Attribution License](https://opendatacommons.org/licenses/by/1-0/): it may be copied and used if the source is credited, which `/data` and each company page do.

It is a selection, not the whole set (about 1.8 million): the companies and LLPs with the largest capital or contribution, the newest ones, and some well-known names. What was done to it:

- **Months left out, because the source is out of step there:** companies of February 2018 (names do not fit their CINs), LLPs of March and April 2016 (addresses belong to other LLPs).
- **Addresses and capital left out** for companies of June 2016, July 2016 and November 2017, where addresses belong to other companies.
- **Single addresses left out** when they name another company, lie in another state, or hold an email address or phone number.
- **Names:** the source breaks long names after 40 letters. They were mended where the break was certain. Names that were cut short, or typed twice, were left out.
- **Status:** not shown. The source says "Active" as of registration, which says nothing about today.
- **One person companies:** no address, as it is often a home. Email addresses were never requested.
- **Contributions of ₹1,000 crore or more** are not shown, as they look like slips in the source.

The CSR reports end in 2020, so those names and listings may be out of date, and the page says so.

## IncorpX

These records were read from the public company pages of IncorpX, which republishes the MCA company master data from [data.gov.in](https://www.data.gov.in/resource/registrars-companies-roc-wise-company-master-data) under the Government Open Data License India. Statuses there are as on 5 August 2026.

**Before launch:** the [terms of IncorpX](https://www.incorpx.io/terms-and-conditions) do not allow its content to be stored or republished without written consent. No more was taken from it on 1 January 2027. Replace these records with the official file before the site goes public.

**Waiting for an API key** (asked for on data.gov.in on 1 January 2027, about 3 business days). When it arrives:

1. The client runs `node scripts/fetch-official.js` and pastes the key when asked. It saves the 9,343 listed companies to `data/official-listed.json`. The key is not saved.
2. `node scripts/use-official.js` reports what would change. With `--write` it replaces every IncorpX record, keeps the same companies, and names any that the official file does not have.
3. Then: put back the former name of Eternal Limited (Zomato Limited, until 20 March 2025) from its own filing, credit data.gov.in under the Government Open Data License India in place of IncorpX (`server.js`, `/data`, company page source line, this file, R27), drop the unused `gst` field and its test, run all tests, restart the preview.

Rehearsed on Goa on 1 January 2027: 8 of 8 companies matched.

## Company filings

Tata Motors Passenger Vehicles: [name change notice to the exchanges](https://cars.tatamotors.com/content/dam/tml/pv/investors/2025/governance-regulatory-information/intimation-to-stock-exchanges/NSEBSENAMECHANGE.pdf). 24 other large companies were missing from IncorpX. Their details come from these pages:

- [Bharti Airtel, Tofler](https://tofler.in/company/L74899HR1995PLC095967/vitals)
- [Larsen & Toubro, annual return](https://investors.larsentoubro.com/upload/ListingCompliance/Annual%20Return%20FY%202022-23.pdf)
- [Kotak Mahindra Bank, shareholding page](https://www.kotak.bank.in/en/investor-relations/investor-information/share-holding-pattern.html)
- [Bajaj Finance, corporate information](https://www.bajajfinserv.in/finance-digital-annual-report-fy25/corporate-information.html)
- [Bajaj Finserv, directors' report](https://www.bajajfinserv.in/finserv-digital-annual-report-fy23/assets/pdf/Directors-Report.pdf)
- [Titan, BRSR](https://nsearchives.nseindia.com/corporate/TITAN_03072026164954_SEnoticeofbrsr.pdf)
- [Nestle India, BRSR](https://nsearchives.nseindia.com/corporate/NESTLEIND1_03062025003115_Nestle_India_BRSR.pdf)
- [Tech Mahindra, MGT-7](https://insights.techmahindra.com/investors/mgt7-annual-return-fy2025-26.pdf)
- [Hindalco, sustainability report](https://www.hindalco.com/Upload/PDF/hindalco-business-responsibility-sustainability-report-2026.pdf)
- [Cipla, BRSR](https://nsearchives.nseindia.com/corporate/CIPLA_18072023234211_BRSR2023Signed.pdf)
- [Eicher Motors, BRSR](https://nsearchives.nseindia.com/corporate/EICHERMOT_29072023163535_EMLIntimationBRSR202223Signed.pdf)
- [Bajaj Auto, letter of offer](https://www.sebi.gov.in/sebi_data/commondocs/mar-2024/Bajaj_Auto_Limited_LOO_p.pdf)
- [Britannia, Tofler](https://www.tofler.in/britannia-industries-ltd/company/L15412WB1918PLC002964)
- [BPCL, corporate background](https://www.bharatpetroleum.in/bharat-petroleum-for/investors/shareholders-information/corporate-background)
- [HPCL, BRSR](https://nsearchives.nseindia.com/corporate/HINDPETRO1_31072026185115_HPCL_BRSR_2026_signed.pdf)
- [Bharat Electronics, particulars](https://bel-india.in/wp-content/uploads/2026/05/Particulars-of-Organisation-Functions-and-Duties-11-05-2026.pdf)
- [Hindustan Aeronautics, Tofler](https://www.tofler.in/hindustan-aeronautics-limited/company/L35301KA1963GOI001622)
- [Trent, BRSR](https://nsearchives.nseindia.com/corporate/TRENT_30052026112857_BRSR_-_2025-26.pdf)
- [PB Fintech, Tofler](https://tofler.in/pb-fintech-limited/company/L51909HR2008PLC037998)
- [Dabur, tribunal order](https://nsearchives.nseindia.com/corporate/DABURU_13032026173736_Letter.pdf)
- [Tata Power, BRSR](https://nsearchives.nseindia.com/corporate/VPTPCL_10062025233557_BRSR.pdf)
- [MRF, Tofler](https://www.tofler.in/mrf-limited/company/L25111TN1960PLC004306)
- [LTIMindtree, Tofler](https://tofler.in/ltimindtree-limited/company/L72900MH1996PLC104693)
- [SBI Life, Tofler](https://tofler.in/sbi-life-insurance-company-limited/company/L99999MH2000PLC129113)
