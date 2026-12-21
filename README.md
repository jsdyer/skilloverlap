# [Skill Overlap](https://coolcode.ca/skilloverlap/)
By Jeffrey Dyer

<!-- coolcode:guide -->
Compare Web Developers with Network and Computer Systems Administrators. At 50 points, 15 of the 35 skills meet the cutoff for both jobs. Select a skill to read its definition, or choose a similar job to try another comparison.
<!-- /coolcode:guide -->

## Reproduce a result

The fixed [December 2026 O*NET® 31.1 database](https://www.onetcenter.org/db_releases.html) supplies all 910 U.S. occupations with paired ratings, covering 10 essential and 25 transferable skills. We retain 31,850 Importance values, the source dates, definitions and up to the first two core tasks in file order. An occupation with only supplemental tasks is marked accordingly. The job dates can differ by years. O*NET-SOC codes describe U.S. jobs. They do not establish Canadian NOC equivalents, qualifications or pay.

[Importance](https://www.onetonline.org/help/online/scales) is standardized as (rating − 1) × 25 and rounded half up. In the [Transferable Skills file](https://www.onetcenter.org/dl_files/database/db_31_1_csv/transferable_skills.csv), filter for IM and 2.B.3.k. Troubleshooting scores 2.12 for 15-1254.00 and 4.00 for 15-1244.00. The display gives 28 and 75, a difference of +47 when the latter is B. Shared skills rank by the lower of the two ratings. Neighbours minimize the mean absolute point difference over all skills, with equal weighting. Differences are descriptive. No significance or hiring conclusion is implied.

The two-row card uses one column per skill. A filled dot means that occupation meets the selected cutoff. A line joins the dots when both occupations meet it. Select a count to open the corresponding rows. “B only” highlights skills meeting the cutoff in B and falling below it in A, ranked by the difference in points. “Higher in B” includes every positive difference regardless of the cutoff. The comparison link keeps both jobs, the cutoff and the selected view.

## Expand or customize

Edit presets, default codes, the threshold, number of suggestions or the Worker endpoint in `web/config.mjs`. Use any pair in `web/skills.json`. To re-create the matrix run `python3 scripts/skills.py`. For a local source directory use `python3 scripts/skills.py --from-dir /path/to/csv`. The JSON includes four source filenames and SHA-256 digests. Verify printouts against the [data dictionary](https://www.onetcenter.org/dictionary/31.1/csv/). For a later release first review the licence, source URL, expected dimensions and suppression rules in the importer, and update release labels, tests and metadata. The importer stops on duplicate, missing, suppressed or inconsistent records. Earlier editions remain in Git.

The matrix needs no credentials. An optional action sends one SOC code through the CoolCode reference Worker to [O*NET Web Services](https://services.onetcenter.org/). Before enabling live checks, register the site URL and description with the National Center for O*NET Development under the [service licence](https://services.onetcenter.org/help/license_data). Confirm your account covers https://coolcode.ca/skilloverlap/. The Worker alone holds `ONET_API_KEY`. No forwarding of custom terms, typed job searches, live-result downloads or local persistence. API ratings appear separately under the [Web Services data licence](https://services.onetcenter.org/help/license_data). A failed or partial lookup is labelled and cannot affect the calculation. Shared bookmarks use a URL fragment. CoolCode receives a tool-level pageview only.

## Test and publish

Run `node --test tests/*.test.mjs`, `python3 -m unittest discover -s tests -v`, then `python3 scripts/build.py`. Install Playwright with `python3 -m pip install -r tests/browser-requirements.txt` and `python3 -m playwright install chromium`, then run `python3 tests/browser_smoke.py`. To preview, serve dist with `python3 -m http.server --directory dist`. Push to main to run the Pages workflow. Confirm the deployed comparison before changing the central CoolCode catalogue. No scheduled data jobs.

Adapted from the [O*NET 31.1 Database](https://www.onetcenter.org/database.html) by the U.S. Department of Labor, Employment and Training Administration (USDOL/ETA), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Jeffrey Dyer selected records, transformed the scale and added calculations. USDOL/ETA has not tested or endorsed these changes. O*NET® is a trademark of USDOL/ETA.
