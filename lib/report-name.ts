/** "AstraVvya_Kundli_Asha_Rao", offered as the PDF's file name. */
export function reportName(kind: string, name: string): string {
  const safe = name.replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return `AstraVvya_${kind}_${safe || "report"}`;
}
