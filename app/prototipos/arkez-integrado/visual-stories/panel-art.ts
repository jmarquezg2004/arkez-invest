import type { StaticImageData } from "next/image";
import type { BeginnerTopic } from "../learning-path";
import bolsa1 from "./paneles/bolsa-1.webp";
import bolsa2 from "./paneles/bolsa-2.webp";
import bolsa3 from "./paneles/bolsa-3.webp";
import bolsa4 from "./paneles/bolsa-4.webp";
import cripto1 from "./paneles/cripto-1.webp";
import cripto2 from "./paneles/cripto-2.webp";
import cripto3 from "./paneles/cripto-3.webp";
import cripto4 from "./paneles/cripto-4.webp";
import venture1 from "./paneles/venture-1.webp";
import venture2 from "./paneles/venture-2.webp";
import venture3 from "./paneles/venture-3.webp";
import venture4 from "./paneles/venture-4.webp";
import fondos1 from "./paneles/fondos-1.webp";
import fondos2 from "./paneles/fondos-2.webp";
import fondos3 from "./paneles/fondos-3.webp";
import fondos4 from "./paneles/fondos-4.webp";
import inmuebles1 from "./paneles/inmuebles-1.webp";
import inmuebles2 from "./paneles/inmuebles-2.webp";
import inmuebles3 from "./paneles/inmuebles-3.webp";
import inmuebles4 from "./paneles/inmuebles-4.webp";
import depositos1 from "./paneles/depositos-1.webp";
import depositos2 from "./paneles/depositos-2.webp";
import depositos3 from "./paneles/depositos-3.webp";
import depositos4 from "./paneles/depositos-4.webp";
import cuentas1 from "./paneles/cuentas-1.webp";
import cuentas2 from "./paneles/cuentas-2.webp";
import cuentas3 from "./paneles/cuentas-3.webp";
import cuentas4 from "./paneles/cuentas-4.webp";
import fiduciarios1 from "./paneles/fiduciarios-1.webp";
import fiduciarios2 from "./paneles/fiduciarios-2.webp";
import fiduciarios3 from "./paneles/fiduciarios-3.webp";
import fiduciarios4 from "./paneles/fiduciarios-4.webp";
import pensiones1 from "./paneles/pensiones-1.webp";
import pensiones2 from "./paneles/pensiones-2.webp";
import pensiones3 from "./paneles/pensiones-3.webp";
import pensiones4 from "./paneles/pensiones-4.webp";
import privado1 from "./paneles/privado-1.webp";
import privado2 from "./paneles/privado-2.webp";
import privado3 from "./paneles/privado-3.webp";
import privado4 from "./paneles/privado-4.webp";
import crowdfunding1 from "./paneles/crowdfunding-1.webp";
import crowdfunding2 from "./paneles/crowdfunding-2.webp";
import crowdfunding3 from "./paneles/crowdfunding-3.webp";
import crowdfunding4 from "./paneles/crowdfunding-4.webp";
import ahorro1 from "./paneles/ahorro-1.webp";
import ahorro2 from "./paneles/ahorro-2.webp";
import ahorro3 from "./paneles/ahorro-3.webp";
import ahorro4 from "./paneles/ahorro-4.webp";
import riesgo1 from "./paneles/riesgo-1.webp";
import riesgo2 from "./paneles/riesgo-2.webp";
import riesgo3 from "./paneles/riesgo-3.webp";
import riesgo4 from "./paneles/riesgo-4.webp";
import consumo1 from "./paneles/consumo-1.webp";
import consumo2 from "./paneles/consumo-2.webp";
import consumo3 from "./paneles/consumo-3.webp";
import consumo4 from "./paneles/consumo-4.webp";
import banca1 from "./paneles/banca-1.webp";
import banca2 from "./paneles/banca-2.webp";
import banca3 from "./paneles/banca-3.webp";
import banca4 from "./paneles/banca-4.webp";
import inmueble1 from "./paneles/inmueble-1.webp";
import inmueble2 from "./paneles/inmueble-2.webp";
import inmueble3 from "./paneles/inmueble-3.webp";
import inmueble4 from "./paneles/inmueble-4.webp";
import mercados1 from "./paneles/mercados-1.webp";
import mercados2 from "./paneles/mercados-2.webp";
import mercados3 from "./paneles/mercados-3.webp";
import mercados4 from "./paneles/mercados-4.webp";
import registro1 from "./paneles/registro-1.webp";
import registro2 from "./paneles/registro-2.webp";
import registro3 from "./paneles/registro-3.webp";
import registro4 from "./paneles/registro-4.webp";
import ia1 from "./paneles/ia-1.webp";
import ia2 from "./paneles/ia-2.webp";
import ia3 from "./paneles/ia-3.webp";
import ia4 from "./paneles/ia-4.webp";
import liquidez1 from "./paneles/liquidez-1.webp";
import liquidez2 from "./paneles/liquidez-2.webp";
import liquidez3 from "./paneles/liquidez-3.webp";
import liquidez4 from "./paneles/liquidez-4.webp";

export const panelArt: Record<BeginnerTopic, readonly StaticImageData[]> = {
  bolsa: [bolsa1, bolsa2, bolsa3, bolsa4],
  cripto: [cripto1, cripto2, cripto3, cripto4],
  venture: [venture1, venture2, venture3, venture4],
  fondos: [fondos1, fondos2, fondos3, fondos4],
  inmuebles: [inmuebles1, inmuebles2, inmuebles3, inmuebles4],
  depositos: [depositos1, depositos2, depositos3, depositos4],
  cuentas: [cuentas1, cuentas2, cuentas3, cuentas4],
  fiduciarios: [fiduciarios1, fiduciarios2, fiduciarios3, fiduciarios4],
  pensiones: [pensiones1, pensiones2, pensiones3, pensiones4],
  privado: [privado1, privado2, privado3, privado4],
  crowdfunding: [crowdfunding1, crowdfunding2, crowdfunding3, crowdfunding4],
  ahorro: [ahorro1, ahorro2, ahorro3, ahorro4],
  riesgo: [riesgo1, riesgo2, riesgo3, riesgo4],
  consumo: [consumo1, consumo2, consumo3, consumo4],
  banca: [banca1, banca2, banca3, banca4],
  inmueble: [inmueble1, inmueble2, inmueble3, inmueble4],
  mercados: [mercados1, mercados2, mercados3, mercados4],
  registro: [registro1, registro2, registro3, registro4],
  ia: [ia1, ia2, ia3, ia4],
  liquidez: [liquidez1, liquidez2, liquidez3, liquidez4],
};
