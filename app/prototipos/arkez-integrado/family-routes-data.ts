// Ruta educativa para el adulto al terminar «La Torre del Ahorro».
// Regla: cada dato lleva su fuente oficial y la fecha en que se consultó. Lo que no aparece en una fuente oficial queda en null
// y la pantalla escribe «verificar con el regulador». No se nombran bancos, brokers ni montos.
import type { Badge, Text } from "./family-tower-data.ts";

export type ProductKind = "save" | "fund" | "broker" | "study" | "retire" | "bond" | "insure";
/** page: leído en la página oficial. search: visto solo en el buscador, sobre el texto de esa página; se pide confirmarlo. */
export type Source = { title: string; url: string; date: string; check: "page" | "search" };
export type Product = { kind: ProductKind; name: Text; who: Text | null; age: Text | null; docs: Text | null; note?: Text; source: Source };
export type Country = { id: string; name: Text; regulators: readonly { name: string; does: Text; url: string }[]; products: readonly Product[] };

const T = (es: string, en: string): Text => ({ es, en });
const date = "2026-12-24";
const page = (title: string, url: string): Source => ({ title, url, date, check: "page" });
const search = (title: string, url: string): Source => ({ title, url, date, check: "search" });
const list = T("Registro de entidades autorizadas", "Register of authorized firms");
const child = T("Cuenta de ahorros para menores", "Savings account for minors");
const fund = T("Fondo de inversión", "Investment fund");

export const countries: readonly Country[] = [
  { id: "co", name: T("Colombia", "Colombia"),
    regulators: [{ name: "Superintendencia Financiera (SFC)", does: list, url: "https://www.superfinanciera.gov.co/publicaciones/13067/industrias-supervisadasentidades-vigiladas-por-la-superintendencia-financiera-de-colombia-13067/" }],
    products: [
      { kind: "save", name: child, who: T("Los más pequeños, por medio de sus representantes legales: padres, tutores o curadores. Los adolescentes, en algunos casos, por sí mismos.", "Younger children, through their legal representatives: parents, guardians or conservators. Teens, in some cases, on their own."), age: null, docs: null, note: T("Es un concepto histórico del supervisor: confirma la regla vigente.", "This is a past opinion from the supervisor: confirm the current rule."),
        source: page("SFC · Cuenta de ahorros, menores de edad", "https://www.superfinanciera.gov.co/publicaciones/18996/normativaconceptos-y-jurisprudencia-conceptoshistorico-doctrina-y-conceptos-anteriores-superintendencias-bancaria-y-de-valores-doctrinas-y-conceptos-financieros-indice-general-cuenta-de-ahorros-18996/") },
      { kind: "fund", name: T("Fondo de inversión colectiva", "Collective investment fund"), who: null, age: null, docs: null, note: T("Solo lo administran sociedades autorizadas por el supervisor.", "Only firms authorized by the supervisor may run one."), source: page("SFC · Boletín Jurídico 109", "https://www.superfinanciera.gov.co/publicaciones/10115155/boletin-juridico-no-109/") },
      { kind: "retire", name: T("Fondo voluntario de pensión", "Voluntary pension fund"), who: null, age: null, docs: null, source: search("SFC · Fondos de pensiones voluntarias", "https://www.superfinanciera.gov.co/publicaciones/9111/informes-y-cifrascifraspensiones-cesantias-y-fiduciariasinformacion-por-sector-pensiones-y-cesantiasregimen-de-ahorro-individual-con-solidaridad-fondos-de-pensiones-voluntariasafiliados-9111/") },
    ] },
  { id: "mx", name: T("México", "Mexico"),
    regulators: [{ name: "Condusef · SIPRES", does: list, url: "https://webapps.condusef.gob.mx/SIPRES/jsp/pub/index.jsp" }, { name: "CNBV", does: T("Supervisor de bancos y fondos", "Supervisor of banks and funds"), url: "https://www.gob.mx/cnbv" }, { name: "CONSAR", does: T("Supervisor del ahorro para el retiro", "Supervisor of retirement savings"), url: "https://www.gob.mx/consar" }],
    products: [
      { kind: "save", name: child, who: T("El padre, la madre o el tutor, mayor de 18 años, a nombre del menor.", "A parent or guardian over 18, in the child's name."), age: T("Desde 1 día de nacido hasta los 17 años y 11 meses.", "From 1 day old to 17 years and 11 months."), docs: T("Acta de nacimiento del menor; identificación oficial vigente del adulto y comprobante de domicilio de máximo 3 meses. Puede cambiar según la institución.", "The child's birth certificate; the adult's valid official ID and proof of address no older than 3 months. This may vary by institution."), source: page("Condusef · Cuentas de ahorro para menores", "https://revista.condusef.gob.mx/usuario-inteligente/mito-o-verdad/2023/04/cuentas-de-ahorro-para-menores/") },
      { kind: "retire", name: T("Cuenta de ahorro para el retiro para niños (Afore Niños)", "Children's retirement savings account (Afore Niños)"), who: T("El padre, la madre o el tutor registra al menor. Para retirar se necesita su autorización.", "A parent or guardian registers the child. Withdrawals need their authorization."), age: T("Menores de edad.", "Minors."), docs: T("Acta de nacimiento o pasaporte del menor, su CURP e identificación oficial del padre o tutor. El tutor, además, el documento que acredita la tutela.", "The child's birth certificate or passport, CURP (ID number) and the parent's or guardian's official ID. Guardians also need proof of guardianship."), source: page("CONSAR · Ahorro de los más pequeños", "https://www.gob.mx/consar/es/articulos/invertir-en-el-ahorro-de-los-mas-pequenos-si-cuenta-y-reditua?idiom=es") },
      { kind: "fund", name: fund, who: null, age: null, docs: null, source: page("CNBV · Portal oficial", "https://www.gob.mx/cnbv") },
    ] },
  { id: "pe", name: T("Perú", "Peru"),
    regulators: [{ name: "SBS", does: T("Supervisor de bancos, seguros y AFP", "Supervisor of banks, insurers and pension funds"), url: "https://www.sbs.gob.pe/" }, { name: "SMV", does: T("Directorio de administradoras de fondos", "Directory of fund managers"), url: "https://www.smv.gob.pe/SIMV/Frm_SabDirectorio_Safm?data=875497EF193E319DAEA61EF877CBA6F972362EAE78" }],
    products: [
      { kind: "save", name: child, who: T("El menor, con autorización y firma del padre, la madre o el tutor.", "The child, with a parent's or guardian's authorization and signature."), age: null, docs: null, source: search("SBS · Finanzas en el cole, módulo 4", "https://www.sbs.gob.pe/Portals/3/jer/Materiales_EF/Secundaria/Secundaria-Modulo-4.pdf") },
      { kind: "insure", name: T("Seguro de vida con ahorro para estudios", "Life insurance with education savings"), who: T("Lo contrata el adulto asegurado.", "The insured adult takes it out."), age: null, docs: null, note: T("Paga los estudios de los hijos si el asegurado fallece, o entrega el fondo acumulado al terminar la póliza.", "It pays for the children's education if the insured dies, or hands over the accumulated fund when the policy ends."), source: search("SBS · Materiales de educación financiera", "https://www.sbs.gob.pe/Portals/0/jer/mat_edu_finan/Jovenes%20y%20adultos/Guias/Domina-tus-finanzas.pdf") },
      { kind: "fund", name: T("Fondo mutuo", "Mutual fund"), who: null, age: null, docs: null, source: search("SMV · Directorio de administradoras", "https://www.smv.gob.pe/SIMV/Frm_SabDirectorio_Safm?data=875497EF193E319DAEA61EF877CBA6F972362EAE78") },
    ] },
  { id: "cl", name: T("Chile", "Chile"),
    regulators: [{ name: "CMF", does: T("Buscador de entidades supervisadas", "Search for supervised firms"), url: "https://www.cmfchile.cl/cmf/principal/Informacion-supervisados/Buscador-de-entidades-supervisadas/" }],
    products: [
      { kind: "save", name: child, who: T("Padres y abuelos, o quien tenga el cuidado personal del niño por resolución judicial, sin importar quién tenga la patria potestad.", "Parents and grandparents, or whoever has personal care of the child by court order, regardless of who holds parental authority."), age: null, docs: null, note: T("Esta regla es de la ley del banco estatal. En otras entidades, pregunta.", "This rule comes from the state bank's law. Ask at other institutions."), source: page("Ley Chile · DL 2079, artículo 34", "https://www.bcn.cl/leychile/navegar?idNorma=6814") },
      { kind: "fund", name: T("Fondo mutuo", "Mutual fund"), who: T("Personas naturales y jurídicas. Para menores: verificar con el regulador.", "Individuals and companies. For minors: check with the regulator."), age: null, docs: null, source: page("CMF Educa · Fondos mutuos", "https://www.cmfchile.cl/educa/621/w3-propertyvalue-988.html") },
      { kind: "retire", name: T("Ahorro previsional voluntario (APV)", "Voluntary pension savings (APV)"), who: T("El adulto que trabaja: dependientes e independientes que estén cotizando. No es una cuenta para niños.", "The working adult: employees and self-employed people making contributions. It is not a children's account."), age: null, docs: null, source: page("CMF Educa · ¿Quiénes pueden efectuar APV?", "https://www.cmfchile.cl/educa/621/w3-article-1336.html") },
    ] },
  { id: "ar", name: T("Argentina", "Argentina"),
    regulators: [{ name: "BCRA", does: T("Entidades financieras", "Financial institutions"), url: "https://www.bcra.gob.ar/entidades-financieras/" }, { name: "CNV", does: T("Agentes y fondos registrados", "Registered brokers and funds"), url: "https://www.cnv.gov.ar/" }],
    products: [
      { kind: "save", name: T("Caja de ahorros para adolescentes", "Savings account for teens"), who: T("El adolescente puede abrirla por sí mismo, salvo que sus representantes legales indiquen lo contrario. Ellos pueden ser cotitulares.", "Teens can open it themselves unless their legal representatives say otherwise. They can be joint holders."), age: T("Desde los 13 años. Con menos edad, un adulto abre una caja y autoriza al menor.", "From age 13. For younger children, an adult opens an account and authorizes the child."), docs: null, source: page("BCRA · Depósitos de ahorro, puntos 3.7 y 3.10", "https://www.bcra.gob.ar/archivos/Pdfs/texord/t-depaho.pdf") },
      { kind: "fund", name: T("Fondo común de inversión abierto", "Open-end mutual fund"), who: T("El adolescente da la orden por internet, con autorización previa de su representante legal.", "The teen places the order online, with prior authorization from their legal representative."), age: T("Desde los 13 años. No aplica a fondos cerrados ni a los de inversores calificados.", "From age 13. Closed-end and qualified-investor funds are excluded."), docs: T("Una cuenta (CBU o CVU) del menor vinculada con la de su representante legal.", "The minor's account (CBU or CVU) linked to their legal representative's."), source: page("CNV · Resolución General 1091/2025", "https://www.boletinoficial.gob.ar/detalleAviso/primera/334908/20251125") },
      { kind: "broker", name: T("Cuenta para invertir en bolsa (subcuenta comitente)", "Brokerage account (subcuenta comitente)"), who: T("El adolescente, con declaración jurada de su representante legal.", "The teen, with a sworn statement from their legal representative."), age: T("Desde los 13 años.", "From age 13."), docs: T("Datos del representante legal: nombre completo, domicilio, nacionalidad, documento de identidad y correo.", "The legal representative's full name, address, nationality, ID number and email."), source: page("CNV · Resolución General 1023/2024", "https://www.boletinoficial.gob.ar/detalleAviso/primera/315259/20241007") },
    ] },
  { id: "br", name: T("Brasil", "Brazil"),
    regulators: [{ name: "Banco Central do Brasil", does: T("Buscador de instituciones", "Institution search"), url: "https://www.bcb.gov.br/meubc/encontreinstituicao" }, { name: "CVM", does: T("Supervisor de fondos e intermediarios", "Supervisor of funds and brokers"), url: "https://www.gov.br/cvm/pt-br" }],
    products: [
      { kind: "save", name: child, who: T("El padre, la madre o el responsable legal representa al menor. Cada institución define sus reglas.", "A parent or legal guardian represents the child. Each institution sets its own rules."), age: T("Menores de 18 años no emancipados.", "Under 18 and not emancipated."), docs: T("Identificación del menor y del responsable legal.", "ID for the child and the legal guardian."), source: page("Gobierno de Brasil · Cuentas para hijos menores", "https://www.gov.br/gestao/pt-br/assuntos/noticias/2026/janeiro/cin-facilita-vida-de-pais-que-desejam-abrir-conta-bancaria-para-filhos-menores-de-idade") },
      { kind: "bond", name: T("Títulos públicos del Tesoro", "Government bonds"), who: T("El menor, con su responsable legal vinculado a la cuenta.", "The child, with their legal guardian linked to the account."), age: null, docs: T("CPF del menor y registro en una institución habilitada.", "The child's CPF (tax ID) and registration with an authorized institution."), source: search("Tesouro Direto · TD Família", "https://www.tesourodireto.com.br/b/td-familia-ensine-seus-filhos-a-investir") },
      { kind: "fund", name: fund, who: null, age: null, docs: null, source: page("Portal do Investidor · Fondos", "https://www.gov.br/investidor/pt-br/investir/tipos-de-investimentos/fundos-de-investimentos") },
    ] },
  { id: "us", name: T("Estados Unidos", "United States"),
    regulators: [{ name: "FDIC · BankFind", does: T("Bancos asegurados", "Insured banks"), url: "https://banks.data.fdic.gov/bankfind-suite/" }, { name: "NCUA", does: T("Cooperativas de crédito", "Credit unions"), url: "https://mapping.ncua.gov/" }, { name: "FINRA · BrokerCheck", does: T("Firmas y asesores de inversión", "Brokerage firms and brokers"), url: "https://brokercheck.finra.org/" }, { name: "SEC · Investor.gov", does: T("Educación para inversionistas", "Investor education"), url: "https://www.investor.gov/" }],
    products: [
      { kind: "save", name: child, who: T("El menor junto con su padre, madre o tutor, que figura en la cuenta hasta que sea adulto.", "The child together with a parent or legal guardian, who stays on the account until the child reaches adulthood."), age: T("Cambia según el estado y la entidad.", "Varies by state and institution."), docs: null, source: search("FDIC · Your Child's Financial Building Blocks", "https://www.fdic.gov/consumer-resource-center/2026-03/your-childs-financial-building-blocks") },
      { kind: "broker", name: T("Cuenta de custodia (UTMA o UGMA)", "Custodial account (UTMA or UGMA)"), who: T("Un adulto la abre y la administra en beneficio del menor.", "An adult opens and manages it for the child's benefit."), age: T("Pasa al joven a la edad que fija su estado: casi siempre entre 18 y 21 años, y hasta 25 en algunos.", "It passes to the young person at the age set by the state: typically 18 to 21, and up to 25 in some."), docs: null, source: page("SEC · Investor.gov, custodial accounts", "https://www.investor.gov/additional-resources/information/military") },
      { kind: "study", name: T("Plan de ahorro para estudios (529)", "Education savings plan (529)"), who: T("El titular abre la cuenta y nombra al beneficiario, que es el estudiante.", "The account holder opens it and names a beneficiary, the student."), age: T("La mayoría están abiertos a todos; algunos piden residir en el estado.", "Most are open to everyone; a few require state residency."), docs: null, note: T("Es una inversión: puede perder valor.", "It is an investment: it can lose value."), source: page("SEC · An Introduction to 529 Plans", "https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins/introduction-529-plans-investor-bulletin") },
    ] },
  { id: "ca", name: T("Canadá", "Canada"),
    regulators: [{ name: "CDIC", does: T("Entidades con depósitos asegurados", "Institutions with insured deposits"), url: "https://www.cdic.ca/depositors/list-of-members/" }, { name: "CIRO", does: T("Firmas de inversión reguladas", "Regulated investment dealers"), url: "https://www.ciro.ca/office-investor/dealers-we-regulate" }],
    products: [
      { kind: "study", name: T("Plan registrado de ahorro para estudios (RESP)", "Registered Education Savings Plan (RESP)"), who: T("Cualquier adulto: padres, abuelos, familiares o amigos.", "Any adult: parents, grandparents, relatives or friends."), age: null, docs: T("Número de seguro social (SIN) de quien lo abre y del beneficiario.", "Social Insurance Number (SIN) for the person opening it and for the beneficiary."), source: search("Gobierno de Canadá · Open a RESP", "https://www.canada.ca/en/services/benefits/education/education-savings/opening-plan.html") },
      { kind: "save", name: child, who: null, age: T("Con menos de 12 años, la entidad verifica la identidad del padre, la madre o el tutor.", "Under 12, the institution verifies the identity of a parent or guardian."), docs: T("Identificación del padre, la madre o el tutor.", "ID for the parent or guardian."), source: search("FINTRAC · Methods to verify identity", "https://fintrac-canafe.canada.ca/guidance-directives/client-clientele/Guide11/11-eng") },
      { kind: "fund", name: fund, who: null, age: null, docs: null, source: search("CIRO · Dealers We Regulate", "https://www.ciro.ca/office-investor/dealers-we-regulate") },
    ] },
  { id: "es", name: T("España", "Spain"),
    regulators: [{ name: "Banco de España", does: T("Registro de entidades", "Register of institutions"), url: "https://www.bde.es/wbe/en/entidades-profesionales/operativa-gestiones/registros/registros-entidades/" }, { name: "CNMV", does: T("Entidades de inversión registradas", "Registered investment firms"), url: "https://www.cnmv.es/portal/consultas/listadoentidad?id=1&tipoent=0" }],
    products: [
      { kind: "save", name: child, who: T("Los representantes legales, normalmente los padres, presentes al abrirla.", "The legal representatives, usually the parents, present when it is opened."), age: T("Menores de 18 años no emancipados. A los 18 operan por sí mismos.", "Under 18 and not emancipated. At 18 they operate it themselves."), docs: T("Si el representante no es el padre ni la madre, prueba de la representación, por ejemplo una sentencia judicial.", "If the representative is not a parent, proof of representation, such as a court ruling."), source: page("Banco de España · Cuentas para menores", "https://clientebancario.bde.es/pcb/es/blog/cuentas-antes-de-los-18.html") },
      { kind: "fund", name: fund, who: null, age: null, docs: null, source: page("CNMV · Fondos de inversión", "https://www.cnmv.es/portal/inversor/fondos-inversion") },
    ] },
];

/** Qué tipo de producto se acerca más a cada meta del juego, en orden. */
const byGoal: Record<string, readonly ProductKind[]> = {
  cercano: ["save", "bond", "fund"], viaje: ["save", "fund", "bond"], estudios: ["study", "insure", "save", "fund"],
  negocio: ["save", "fund", "broker"], futuro: ["retire", "fund", "broker", "bond", "study"],
};
/** Lo que el jugador demostró en la torre y con qué tipo de producto se practica en la vida real. */
const byBadge = new Map<Badge, readonly ProductKind[]>(Object.entries({
  canastas: ["fund"], sangrefria: ["fund", "broker"], cosecha: ["broker", "fund"], paciencia: ["save", "retire"], interes: ["save", "bond"],
  clave: ["save"], riego: ["retire", "save"], puente: ["study", "save"], semilla: ["fund", "retire"],
}) as [Badge, ProductKind[]][]);
export type Step = Product & { badge: Badge | null };
/** Ordena los productos del país: primero la meta elegida, después los logros. Nunca inventa ni esconde productos. */
export function routeFor(country: string, goal: string, won: readonly Badge[] = []): Step[] {
  const found = countries.find((c) => c.id === country); if (!found) return [];
  const wish = byGoal[goal] ?? byGoal.cercano;
  const points = (p: Product) => (wish.includes(p.kind) ? 10 - wish.indexOf(p.kind) * 2 : 0) + (won.some((b) => byBadge.get(b)?.includes(p.kind)) ? 1 : 0);
  return [...found.products].sort((a, b) => points(b) - points(a)).map((p) => ({ ...p, badge: won.find((b) => byBadge.get(b)?.includes(p.kind)) ?? null }));
}
export const routeNotice = T("Esto es una ruta general educativa, no asesoría financiera, legal ni tributaria. Requisitos sujetos a cambio: verifica con la entidad y el regulador.", "This is a general educational route, not financial, legal or tax advice. Requirements may change: check with the institution and the regulator.");
