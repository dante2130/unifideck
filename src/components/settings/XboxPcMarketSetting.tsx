import { useCallback, useEffect, useMemo, useState } from "react";
import { ButtonItem, DropdownItem, Field } from "@decky/ui";
import { useTranslation } from "react-i18next";
import { rpcRoutes } from "../../api/rpc-routes";
import { callXboxPc } from "../../stores/xbox-pc-store";
import { PanelSectionRow } from "../shared/QamSection";

// ISO 3166-1 alpha-2 identifiers used in the catalog's market parameter.
const REGION_CODES = `
AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ
BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR
CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR
GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU
ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ
LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ
MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF
PG PH PK PL PM PN PR PS PT PW QA RE RO RS RU RW SA SB SC SD SE SG SH SI
SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR
TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW
`
  .trim()
  .split(/\s+/);

export function XboxPcMarketSetting() {
  const { t, i18n } = useTranslation();
  const [saved, setSaved] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const language = i18n.resolvedLanguage;

  const options = useMemo(() => {
    const names = new Intl.DisplayNames(language, { type: "region" });
    const collator = new Intl.Collator(language);
    const regions =
      saved && !REGION_CODES.includes(saved)
        ? [...REGION_CODES, saved]
        : REGION_CODES;
    const named = regions.map((data) => ({
      data,
      label: `${names.of(data) ?? data} (${data})`,
    }));
    return [
      { data: "", label: t("settings.languageAuto") },
      ...named.sort((a, b) => collator.compare(a.label, b.label)),
    ];
  }, [language, saved, t]);

  const load = useCallback(async () => {
    setFailed(false);
    const result = await callXboxPc<string>(rpcRoutes.getXboxPcMarket);
    if (result.ok) setSaved(result.data);
    else setFailed(true);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async (market: string) => {
    if (market === saved) return;
    setBusy(true);
    setFailed(false);
    const result = await callXboxPc<string>(rpcRoutes.setXboxPcMarket, market);
    if (result.ok) setSaved(result.data);
    else setFailed(true);
    setBusy(false);
  };

  if (saved === null) {
    return failed ? (
      <PanelSectionRow>
        <ButtonItem
          description={t("xboxPc.market.error")}
          onClick={() => void load()}
        >
          {t("common.retry")}
        </ButtonItem>
      </PanelSectionRow>
    ) : null;
  }

  return (
    <PanelSectionRow>
      <DropdownItem
        label={t("xboxPc.market.label")}
        description={t("xboxPc.market.help")}
        rgOptions={options}
        selectedOption={saved}
        disabled={busy}
        onChange={(option) => void save(String(option.data))}
      />
      {failed && <Field label={t("xboxPc.market.error")} />}
    </PanelSectionRow>
  );
}
