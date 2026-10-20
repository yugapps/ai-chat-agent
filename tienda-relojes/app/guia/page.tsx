import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/page-hero";
import { getHouses } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Guia de relojería",
  description:
    "Como se lee un reloj: caja, esfera, agujas, bisel y movimiento. Los tipos de mecanismo, las complications, que significa 300 metros y como distinguir una copia de un original.",
};

const Secciones = [
  { id: "leer", n: "01", t: "Las cinco cosas que hay que mirar" },
  { id: "movimientos", n: "02", t: "Tipos de movimiento" },
  { id: "complications", n: "03", t: "Complications" },
  { id: "buceo", n: "04", t: "Que significa 300 metros" },
  { id: "materiales", n: "05", t: "Materiales de caja" },
  { id: "copias", n: "06", t: "Distinguir una copia de un original" },
  { id: "comprar", n: "07", t: "Como comprar un original" },
];

export default function GuiaPage() {
  const houses = getHouses().filter(
    (h) => h.slug !== "all-products" && h.slug !== "general",
  );

  return (
    <>
      <PageHero
        eyebrow="Guia"
        title="Como se lee un reloj."
        lede="Un reloj de pulsera tiene cinco cosas que hay que mirar: la caja, la esfera, las agujas, el bisel y el movimiento. Con esas cinco ya distingues un buen reloj de uno mediocre, y entiendes por que un GMT no es un reloj de Caller."
        breadcrumb={[{ href: "/guia/", label: "Guia" }]}
      />

      <section className="mx-auto max-w-[1400px] px-5 py-14 lg:px-8 lg:py-18">
        <div className="grid gap-14 lg:grid-cols-[240px_1fr]">
          <nav aria-label="Indice de la guia" className="hidden lg:block">
            <div className="sticky top-[135px]">
              <p className="eyebrow mb-5">En esta guia</p>
              <ol className="space-y-3">
                {Secciones.map((s) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      className="group flex gap-3 text-sm text-muted transition-colors hover:text-brass"
                    >
                      <span className="font-mono text-[11px] text-brass-soft">
                        {s.n}
                      </span>
                      {s.t}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>

          <div className="prose-kb max-w-3xl">
            {/* 01 */}
            <h2 id="leer">Las cinco cosas que hay que mirar</h2>
            <p>
              Cuando alguien te pide opinion sobre un reloj, no empieces por la
              marca. Mira la caja, luego la esfera, luego las agujas, luego el
              bisel y por ultimo el movimiento. Ese orden te dice cosas
              concretas.
            </p>
            <h3>La caja</h3>
            <p>
              La caja protege el movimiento y define el tamaño y el peso. Mide el
              diametro entre las asas y el grosor de perfil: un reloj de 38 mm con
              11 mm de alto se porta de forma muy distinta a uno de 42 mm con 14.
              El acabado importa mas de lo que parece: un pulido y un cepillado
              en la misma caja, bien hechos, indican un trabajo de acabado real.
            </p>
            <h3>La esfera</h3>
            <p>
              Es la superficie de lectura. Preguntate tres cosas: se lee de un
              vistazo? tiene indice suficiente o son cuatro rayitas perdidas? y
              el contraste entre fondo y agujas aguanta una sala con luz?
              Una esfera sobria con mucho aire suele ser mas legible y mas dificil
              de copiar mal que una llena de adornos.
            </p>
            <h3>Las agujas</h3>
            <p>
              Es el detalle mas fino y el que mas delata. Las agujas deben estar
              alineadas con la esfera, tener el mismo grosor en toda su longitud y
              una punta limpia. Un bonne nuit o una lollipop son marcas de casa
              reconocibles: las Mercedes de Rolex, las hojas de Patek, las de
              Broad Arrow de Omega. En las copias, las agujas suelen venir
              genéricas.
            </p>
            <h3>El bisel</h3>
            <p>
              Depende de la funcion. En buceo, cuenta los minutos de inmersion
              y por eso tiene clics y una marca luminosa en el cero. En un GMT,
              marca las 24 horas con dos tonos. En un cronografo, marca tachymeter.
              Un bisel liso en un buceo es una decision, no un error.
            </p>
            <h3>El movimiento</h3>
            <p>
              Si puedes ver el fondo de la caja, mira tres cosas: el finisaje de
              los puentes (Cotes de Geneve, perlage, anglage en las aristas), si
              el rotor es de oro o de acero, y si el segundero se mueve continuo
              o a saltos. Un Patek con el segundero codorniz y un Rolex con segundero
              continuo son dos Electronicas opuestas, y se distinguen a simple
              vista.
            </p>

            {/* 02 */}
            <h2 id="movimientos">Tipos de movimiento</h2>
            <ul>
              <li>
                <strong className="text-bone">Cuarzo.</strong> Un cristal de
                germanio o de niobio vibra a 32.768 hercios y el segundero avanza a
                saltos. Preciso, barato de mantener, y la razon por la que casi
                todos los relojes suizos de buceo profesionales son a quartz.
              </li>
              <li>
                <strong className="text-bone">Automatico.</strong> Un rotor que
                gira con el movimiento de tu muñeca carga el resorte. Mas grueso,
                mas bonito de mirar y mas perfecto de mantener cuando se usa.
              </li>
              <li>
                <strong className="text-bone">Carga manual.</strong> Sin rotor: la
                corona da cuerda. Es lo que mas se ve en los relojes de alta
                relojería, porque permite una caja mas fina y un momento de
                ritual diario.
              </li>
              <li>
                <strong className="text-bone">GMT.</strong> Un segundo huso de 24
                horas, manejado por una rueda independiente. En los GMT-Boeing de
                Rolex, la rueda gira en sentido contrario y sirve para la hora
                local; en los de Patek o Jaeger, la rueda gira en el mismo sentido
                y hace de segundero.
              </li>
              <li>
                <strong className="text-bone">Cronografo.</strong> Mide
                intervalos: pulsas, arranca, y el segundero central suma. La
                mayoria de los automaticos usa embrague vertical con rueda de
                columnas; los de carga manual, embrague horizontal.
              </li>
            </ul>

            {/* 03 */}
            <h2 id="complications">Complications</h2>
            <p>
              Una complication es una funcion extra. Y hay una ironia en el
              oficio: casi ninguna mejora la precision. Un tourbillon no hace
              que el reloj corra mas exacto; lo que hace es girar el escape para
              promediar los errores de posicion. Se paga por el spectacle del mecanismo y por lo que cuesta llevar una idea hasta el extremo.
            </p>
            <ul>
              <li>
                <strong className="text-bone">Fecha.</strong> La mas simple: un
                disco bajo las 6 con el dia. El problema de siempre son los meses
                de 31 dias.
              </li>
              <li>
                <strong className="text-bone">Calendario perpetuo.</strong> Sabe
                cuantos dias tiene cada mes, incluido febrero en los años
                bisiestos. Se corrige con un solo boton. Louis Cottier lo invento
                en 1755 y Patek lo fabrica desde hace mas de dos siglos.
              </li>
              <li>
                <strong className="text-bone">Fase de luna.</strong> Un disco con
                29,5 dias de rotacion. La razon de la luna y las fases salen del
                mismo disco.
              </li>
              <li>
                <strong className="text-bone">Tourbillon.</strong> La jaula que
                gira, inventada en 1795 por Antoine Preziuso para compensar los
                errores de posicion del reloj de bolsillo.
              </li>
              <li>
                <strong className="text-bone">Minuto repetidor.</strong> El
                reloj golpea las horas, los minutos y los cuartos con una
                camana. Es la complication mas bonita y la mas cara de hacer.
              </li>
            </ul>

            {/* 04 */}
            <h2 id="buceo">Que significa 300 metros</h2>
            <p>
              Segun la norma ISO 6425, un reloj de buceo debe sobrevivir a 300
              metros de immersion real, no solo a la presion de un laboratorio. Eso
              implica corona roscada, tapa de fondo roscada, junta nueva en cada
              apertura y una caja que aguanta el golpe.
            </p>
            <p>
              La consecuencia practica: un reloj de buceo de 300 m aguanta, en
              Snorkeling, unos 50 metros. Para bucear en serio hace falta un
              reloj de 1000 m o mas. Y al otro extremo, un reloj de 30 m es un
              reloj de vestirse: si le cae agua, se daña. La cifra no es
              decorativa, es una especificacion de uso.
            </p>

            {/* 05 */}
            <h2 id="materiales">Materiales de caja</h2>
            <ul>
              <li>
                <strong className="text-bone">Acero 316L.</strong> El estandar.
                Mas de 16% de cromo, muy resistente a la corrosion, el material de
                casi todos los relojes de buceo.
              </li>
              <li>
                <strong className="text-bone">Acero 904L.</strong> Con mas
                niquel y mucho mas cobre. Resiste mejor el acido sulfúrico del
                mar y se pule mas facil. Es mas caro de trabajar.
              </li>
              <li>
                <strong className="text-bone">Titanio.</strong> La mitad de
                peso que el acero y el doble de resistencia. Se pela mas
                facilmente: cualquier rayon es permanente.
              </li>
              <li>
                <strong className="text-bone">Cerámica.</strong> Dura
                muchisimo y no se raya. Frágil al golpe directo.
              </li>
              <li>
                <strong className="text-bone">Oro.</strong> 18 quilates, por
                peso. Un Daytona en oro pesa mas de 200 gramos en la muñeca.
              </li>
            </ul>

            {/* 06 */}
            <h2 id="copias">Distinguir una copia de un original</h2>
            <p>
              Este es el punto practico, y la razon por la que la biblioteca
              documenta cada referencia con tanto detalle. Una copia de alta
              calidad es facil de vender de lejos y casi imposible de detectar
              sin el reloj en la mano. Con el reloj en la mano, hay una lista
              corta de pruebas que funcionan.
            </p>
            <ul>
              <li>
                <strong className="text-bone">El peso.</strong> Un original de
                acero pesa lo que dice. Una copia con caja de aleacion vacia
                siempre pesa menos, y la diferencia se nota en la mano.
              </li>
              <li>
                <strong className="text-bone">El segundero.</strong> En un
                automatico suizo o japones el segundero avanza continuo, sin
                saltos. Si avanza a saltos en un reloj que dice automatico, hay
                un motor electrico debajo.
              </li>
              <li>
                <strong className="text-bone">El fondo de la caja.</strong> Un
                original conautomatico y cuatro tornillos tiene un rotor y un
                puente con finisaje. Si el fondo es liso y plano, no hay
                automatico que ver.
              </li>
              <li>
                <strong className="text-bone">El ajuste de las agujas.</strong> En
                un original las agujas son concetricas y tienen el mismo grosor en
                toda su longitud. En las copias suelen ser planas, mal alineadas o
                de calibre desigual.
              </li>
              <li>
                <strong className="text-bone">La corona.</strong> En un Oyster
                genuine el emblema esta grabado y la corona tiene tres o cinco
                ranuras limpias y parejas.
              </li>
              <li>
                <strong className="text-bone">El lume.</strong> Los originales
                usan materiales como Super-LumiNova BGW9, C3 o tritio en los
                diver antiguos. Un lume que brilla azul en la oscuridad y verde
                con la luz es una pista.
              </li>
            </ul>
            <p>
              Y la prueba que mas pesa: el papel. Un original viene con
              certificado, libro de garantia, numero de serie y documentacion de
              la marca. Una copia no. Si el vendedor no puede dar un numero de
              serie que coincida con el que aparece en el certificado, no hay
              original.
            </p>

            {/* 07 */}
            <h2 id="comprar">Como comprar un original</h2>
            <p>
              La ruta segura es el distribuidor autorizado: las marcas tienen
              una red propia de-details en cada pais, y en Colombia hay
              distribuidores oficiales de Omega, Tissot, Longines, Seiko, Casio,
              Oris y Citizen, entre otras. Un reloj con garantia y certificado
              de la marca nunca es una copia.
            </p>
            <p>
              La segunda ruta es el mercado de segunda mano, y ahi hay que saber
              lo que se mira: numero de serie contra archivo de la marca, caja
              y corona sin desgaste, bisel y esfera coherentes entre si, y que el
              movimiento corresponda al modelo. Un reloj de la marca correcta con
              un movimiento equivocado es una troca, y vale bastante menos.
            </p>
            <p>
              La tercera ruta es el mercado gris: importadores que compran en
              Hong Kong o en auctions y venden sin garantia oficial. Ahi el
              precio baja, y con el precio baja tambien la proteccion.
            </p>
            <div className="mt-8 border border-brass/15 p-6">
              <p className="eyebrow mb-3 text-[10px]">Precios de referencia</p>
              <p className="text-sm leading-relaxed text-muted">
                Un original de alta gama nuevo ronda entre los 6.000 y los
                30.000 dolares, segun la casa y el modelo; los automaticos
               Comparer de acero de buceo rondan los 8.000 a 12.000. Un quartz
                de buceo profesional esta por debajo de los 2.000. Si te ofrecen
                un original a una fraccion de esos precios, casi siempre es una
                copia bien hecha.
              </p>
            </div>

            <div className="mt-10 rounded-sm border border-brass/15 p-6">
              <p className="eyebrow mb-3 text-[10px]">Sobre esta biblioteca</p>
              <p className="text-sm leading-relaxed text-muted">
                La biblioteca documenta el diseño y las especificaciones de
                {houses.length} casas para poder compararlas. No vendemos relojes,
                no cotizamos precios y no estamos autorizados por ninguna de las
                marcas citadas. Si buscas un original, la ruta es el distribuidor
                autorizado.
              </p>
              <Link href="/casas/" className="btn btn-ghost mt-5 text-[11px]">
                Explorar las {houses.length} casas
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
