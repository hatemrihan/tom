import { Bebas_Neue } from "next/font/google";

/** The tall, narrow letters of the Lookbook's big word. Loaded only where it is used. */
export const condensed = Bebas_Neue({ weight: "400", subsets: ["latin"], display: "swap", preload: false });
