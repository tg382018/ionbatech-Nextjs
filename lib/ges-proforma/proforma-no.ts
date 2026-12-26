export type ProformaNo = { year: number; no: number };

export const formatProformaNo = ({ year, no }: ProformaNo) =>
  `PF-${year}-${String(no).padStart(4, "0")}`;
