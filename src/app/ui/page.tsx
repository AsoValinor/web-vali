import { Fragment } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { claseBoton, type VarianteBoton } from "@/components/boton";
import BotonCancelarReserva from "@/components/BotonCancelarReserva";
import BotonDiscord from "@/components/BotonDiscord";
import BotonInscripcion from "@/components/BotonInscripcion";
import Carne from "@/components/Carne";
import Flecha from "@/components/Flecha";
import Hecho from "@/components/Hecho";
import Icono from "@/components/Icono";
import Plazas from "@/components/Plazas";
import SelectorDia from "@/components/SelectorDia";
import TarjetaAdmision from "@/components/TarjetaAdmision";
import AgendaReservas from "@/components/AgendaReservas";
import Cabecera from "@/components/Cabecera";
import CalendarioReservas from "@/components/CalendarioReservas";
import CambioVista from "@/components/CambioVista";
import Menu from "@/components/Menu";
import { claseEnlace } from "@/components/enlace";
import { ETIQUETAS_TIPO } from "@/lib/actividades";
import type { SolicitudVisible } from "@/lib/admision";
import type { ReservaVista } from "@/lib/reservas";
import { TIPOS_ACTIVIDAD } from "@/lib/validaciones";
import estilosCampo from "@/components/campo.module.css";
import inscripcion from "@/components/boton-inscripcion.module.css";
import fActividad from "@/components/formulario-actividad.module.css";
import fInvitado from "@/components/formulario-invitado.module.css";
import fReserva from "@/components/formulario-reserva.module.css";
import fSocio from "@/components/formulario-socio.module.css";
import tarjetaAdmision from "@/components/tarjeta-admision.module.css";
import icono from "../icon.png";
import noSocio from "../no-socio/no-socio.module.css";
import inicio from "../page.module.css";
import actividades from "../socios/actividades/actividades.module.css";
import admisiones from "../socios/admisiones/admisiones.module.css";
import invitados from "../socios/invitados/invitados.module.css";
import reservas from "../socios/reservas/reservas.module.css";
import socios from "../socios/socios.module.css";
import Campos from "./Campos";
import Formularios from "./Formularios";
import Muestra from "./Muestra";
import Paleta from "./Paleta";
import SelectorTema from "./SelectorTema";
import styles from "./ui.module.css";

/* ============================================================
   /ui — RUTA TEMPORAL para probar el rediseño. Borrar la carpeta
   src/app/ui cuando termine: nada más depende de ella.

   - Los componentes de src/components se importan tal cual.
   - Lo que hoy es marcado suelto dentro de las páginas (cabeceras,
     tarjetas, filtros, tabla...) se COPIA aquí, pero usando los CSS
     Modules reales: un cambio de estilo se ve en los dos sitios; un
     cambio de HTML en una página hay que traerlo a mano.
   - Solo existe en desarrollo y no lee la sesión ni la BD.
   ============================================================ */

export const metadata: Metadata = { title: "UI · Valinor" };

type Estilos = Record<string, string>;

const SECCIONES = [
  ["carne", "Carné"],
  ["colores", "Colores"],
  ["textos", "Textos"],
  ["botones", "Botones"],
  ["campos", "Campos"],
  ["enlaces", "Enlaces"],
  ["pildoras", "Píldora"],
  ["cabeceras", "Cabeceras y pie"],
  ["bloques", "Portada y menús"],
  ["filtros", "Filtros y avisos"],
  ["listados", "Listados"],
  ["admisiones", "Admisiones"],
  ["formularios", "Formularios"],
  ["estados", "Estados de formulario"],
];

const BOTONES: [VarianteBoton, string, string][] = [
  ["principal", "Guardar", "Guardando…"],
  ["secundario", "Modificar", "Abriendo…"],
  ["exito", "Aceptar", "Aceptando…"],
  ["aviso", "Reactivar", "Reactivando…"],
  ["peligro", "Eliminar", "Eliminando…"],
];

const ESCALA = [
  ["display", "portada"],
  ["2xl", "título de página"],
  ["xl", "título de sección o formulario"],
  ["lg", "título de tarjeta o grupo"],
  ["base", "texto y campos"],
  ["sm", "etiquetas, ayudas y botones"],
  ["xs", "perfil de la cabecera y «Más información»"],
];

const SECCIONES_CON_MENU: [string, Estilos][] = [
  ["actividades", actividades],
  ["reservas", reservas],
  ["invitados", invitados],
  ["admisiones", admisiones],
];

const FORMULARIOS_CSS = [
  { nombre: "reserva", s: fReserva },
  { nombre: "actividad", s: fActividad },
  { nombre: "invitado", s: fInvitado },
  { nombre: "socio", s: fSocio },
];

function Seccion({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <section id={id} className={styles.seccion}>
      <h2>{SECCIONES.find(([clave]) => clave === id)?.[1]}</h2>
      {children}
    </section>
  );
}

function TarjetaActividad({
  nombre,
  tipo,
  verbo,
  descripcion,
  children,
}: {
  nombre: string;
  tipo: string;
  verbo: string;
  descripcion?: string;
  children: React.ReactNode;
}) {
  const s = actividades;
  return (
    <li className={s.tarjeta}>
      <div className={s.tarjetaCabecera}>
        <div>
          <h3 className={s.tarjetaNombre}>{nombre}</h3>
          <p className={s.tarjetaFecha}>
            {ETIQUETAS_TIPO[tipo]} · 15 de noviembre de 2026 · {verbo} por <strong>Ainhoa</strong>
          </p>
        </div>
      </div>
      {descripcion && <p className={s.descripcion}>{descripcion}</p>}
      {children}
    </li>
  );
}

function ActividadAbierta({
  nombre,
  tipo,
  apuntados,
  tope,
  yo = false,
}: {
  nombre: string;
  tipo: string;
  apuntados: string[];
  tope: number | null;
  /** true: el primero de la lista soy yo. */
  yo?: boolean;
}) {
  const s = actividades;
  const huecos = tope === null ? null : tope - apuntados.length;
  return (
    <TarjetaActividad
      nombre={nombre}
      tipo={tipo}
      verbo="Anunciada"
      descripcion="No hace falta experiencia previa. Trae dados si tienes."
    >
      <div className={s.participantes}>
        <span className={s.participantesLabel}>
          Apuntados ({apuntados.length}
          {tope !== null && ` de ${tope}`})
        </span>
        {apuntados.length === 0 ? (
          <span className={s.sinParticipantes}>
            Nadie apuntado todavía: sé el primero.
          </span>
        ) : (
          <span>
            {apuntados.map((n, i) => (
              <Fragment key={n}>
                {i > 0 && ", "}
                {yo && i === 0 ? <strong>tú</strong> : n}
              </Fragment>
            ))}
          </span>
        )}
      </div>
      <div className={s.acciones}>
        <div className={s.plazas}>
          <Plazas apuntados={apuntados.length} tope={tope} />
        </div>
        <BotonInscripcion actividadId="ui" apuntado={yo} plazasLibres={huecos} />
      </div>
    </TarjetaActividad>
  );
}

const RESERVAS: ReservaVista[] = [
  { id: "ui-1", nombre: "Catan y café", sala: "MESA_PEQUENA", inicio: 660, fin: 780, participantes: 4, responsable: "Beñat", esMia: false, puedeCancelar: false },
  { id: "ui-2", nombre: "Torneo de Magic", sala: "SALA_GRANDE", inicio: 960, fin: 1200, participantes: 16, responsable: "Itziar", esMia: false, puedeCancelar: false },
  { id: "ui-3", nombre: "La Llamada de Cthulhu", sala: "SALA_PEQUENA", inicio: 1020, fin: 1260, participantes: 6, responsable: "Ainhoa", esMia: true, puedeCancelar: true },
];

export default function UiPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const anio = new Date().getFullYear();

  const solicitud = (id: string, estado: string, votos: number): SolicitudVisible => ({
    id,
    nombre: "Lucía",
    apellidos: "Ejemplo",
    tipoSocio: "ORDINARIO",
    comoNosConociste: "Por una amiga que ya es socia. Vine a dos tardes de juegos.",
    porqueQuieres: "Quiero jugar a rol con regularidad y conocer gente.",
    presentacion: "¡Hola! Me gustan los juegos de mesa y pintar miniaturas.",
    estado,
    fechaLimite: new Date(Date.now() + 5 * 86_400_000),
    votos: Array.from({ length: votos }, (_, i) => ({
      motivo: `Motivo de ejemplo ${i + 1}`,
      createdAt: new Date(),
    })),
  });

  return (
    <div className={styles.pagina}>
      <nav className={styles.indice} aria-label="Secciones">
        <SelectorTema />
        {SECCIONES.map(([id, nombre]) => (
          <a key={id} href={`#${id}`}>{nombre}</a>
        ))}
      </nav>

      <main>
        <h1 className={styles.titulo}>UI de Valinor</h1>
        <p className={styles.entradilla}>
          Todos los elementos de la web con sus estilos reales y datos de
          ejemplo. Puedes pulsar cualquier cosa: los envíos y los enlaces de las
          muestras están bloqueados.
        </p>

        <Seccion id="carne">
          <Muestra titulo="Socio, aliado, junta, registrado y sin sesión" origen="src/components/Carne.tsx">
            <div className={styles.fila}>
              <Carne nombre="Un nombre de Discord larguísimo" isSocio />
              <Carne nombre="Iker" isSocio esAliado />
              <Carne nombre="Ainhoa" isSocio esJunta />
              <Carne nombre="Beñat" />
              <Carne />
            </div>
          </Muestra>
        </Seccion>

        <Seccion id="colores">
          <Paleta />
        </Seccion>

        <Seccion id="textos">
          <Muestra titulo="Escala" origen="src/app/globals.css">
            <div className={styles.pila}>
              {ESCALA.map(([token, uso]) => (
                <div key={token}>
                  <code>--text-{token}</code> · {uso}
                  <p
                    style={{
                      fontSize: `var(--text-${token})`,
                      fontWeight: /sm|base/.test(token) ? 400 : "var(--weight-bold)",
                      lineHeight: /sm|base/.test(token) ? 1.5 : 1.2,
                    }}
                  >
                    Reserva la sala grande el sábado 15
                  </p>
                </div>
              ))}
              <p>
                Normal 400 · <span style={{ fontWeight: "var(--weight-semibold)" }}>Seminegrita 600</span> ·{" "}
                <span style={{ fontWeight: "var(--weight-bold)" }}>Negrita 700</span>
              </p>
            </div>
          </Muestra>
          <Muestra titulo="Portada" origen="src/app/page.module.css">
            <h1 className={inicio.title}>Todo Valinor, en un solo lugar</h1>
            <p className={inicio.text}>
              Entra con tu cuenta de Discord para ver tu carné.
            </p>
          </Muestra>
          {SECCIONES_CON_MENU.map(([nombre, s]) => (
            <Muestra
              key={nombre}
              titulo={`Título de ${nombre}`}
              origen={`src/app/socios/${nombre}/${nombre}.module.css`}
            >
              <div className={s.intro}>
                <h1 className={s.title}>Título de la sección</h1>
                <p className={s.subtitle}>
                  Texto de introducción con una parte <strong>destacada</strong>.
                </p>
              </div>
            </Muestra>
          ))}
          <Muestra titulo="Títulos de sección" origen="actividades · admisiones">
            <h2 className={actividades.listaTitulo}>Próximas actividades</h2>
            <h2 className={admisiones.seccionTitle}>
              En votación <span className={admisiones.cuenta}>2</span>
            </h2>
            <p className={admisiones.notaSeccion}>
              Al reactivar, <strong>se borran todos sus votos</strong>.
            </p>
          </Muestra>
        </Seccion>

        <Seccion id="botones">
          <Muestra titulo="Variantes" origen="src/components/boton.ts · boton.module.css">
            <div className={styles.pila}>
              {BOTONES.map(([variante, texto, cargando]) => (
                <div key={variante} className={styles.fila}>
                  <code className={styles.variante}>{variante}</code>
                  <button type="button" className={claseBoton(variante)}>{texto}</button>
                  <button type="button" className={claseBoton(variante)} disabled>{texto}</button>
                  <button type="button" className={claseBoton(variante)} disabled aria-busy>{cargando}</button>
                </div>
              ))}
              <div className={styles.fila}>
                <code className={styles.variante}>solo icono</code>
                <button type="button" className={claseBoton("secundario", { icono: true })} aria-label="Salir" title="Salir"><Icono nombre="salir" /></button>
              </div>
              <div className={styles.fila}>
                <code className={styles.variante}>con flecha</code>
                <Link href="/socios" className={claseBoton("principal")}>Ir a la zona de socios<Flecha /></Link>
                <Link href="/socios/reservas" className={claseBoton("secundario")}>Ver y reservar<Flecha /></Link>
                <Link href="/" className={claseBoton("secundario")}><Flecha atras />Volver al inicio</Link>
              </div>
              <button type="button" className={claseBoton("principal", { ancho: true })}>
                A todo el ancho (envío de formularios)
              </button>
            </div>
          </Muestra>
          <Muestra titulo="Entrar con Discord" origen="src/components/BotonDiscord.tsx">
            <BotonDiscord />
          </Muestra>
          <Muestra titulo="Cancelar reserva" origen="src/components/BotonCancelarReserva.tsx">
            <BotonCancelarReserva id="ui" nombre="Torneo de Magic" />
          </Muestra>
          <Muestra titulo="Inscripción" origen="src/components/BotonInscripcion.tsx" sinUso>
            <div className={styles.fila}>
              <BotonInscripcion actividadId="ui" apuntado={false} plazasLibres={3} />
              <BotonInscripcion actividadId="ui" apuntado plazasLibres={3} />
              <BotonInscripcion actividadId="ui" apuntado={false} plazasLibres={0} />
              <p className={inscripcion.aviso}>La última plaza se acaba de llenar.</p>
            </div>
          </Muestra>
        </Seccion>

        <Seccion id="campos">
          <Campos />
        </Seccion>

        <Seccion id="enlaces">
          <Muestra titulo="Dentro de una frase" origen="src/components/enlace.ts · enlace.module.css">
            <p>
              Tu cuenta está conectada.{" "}
              <Link href="/no-socio" className={claseEnlace}>Mira cómo hacerte socio</Link>.
            </p>
          </Muestra>
          <Muestra titulo="Dentro de un error" origen="src/components/FormularioActividad.tsx">
            <p className={fActividad.formError}>
              El invitado 00000001R no está dado de alta.{" "}
              <Link href="/socios/invitados" className={claseEnlace}>Dar de alta al invitado</Link>
            </p>
          </Muestra>
        </Seccion>

        <Seccion id="pildoras">
          <Muestra titulo="Votación a punto de cerrarse" origen="src/components/tarjeta-admision.module.css">
            <div className={styles.pila}>
              <p>
                Es la única. Una píldora marca un estado excepcional; tipos,
                espacios, nombres y cantidades van como texto.
              </p>
              <div className={styles.fila}>
                <span className={tarjetaAdmision.urgente}>2 días restantes</span>
                <span className={tarjetaAdmision.contador}>5 días restantes</span>
              </div>
            </div>
          </Muestra>
        </Seccion>

        <Seccion id="cabeceras">
          <Muestra titulo="Sin sesión" origen="src/components/Cabecera.tsx">
            <Cabecera href="/" a="la portada" sinMenu />
          </Muestra>
          <Muestra titulo="No socio, con foto" origen="src/components/Cabecera.tsx">
            <Cabecera
              href="/"
              a="la portada"
              user={{ name: "Ainhoa", image: icono.src }}
              sinMenu
            />
          </Muestra>
          <Muestra titulo="Socio, sin foto" origen="src/components/Cabecera.tsx">
            <Cabecera
              href="/socios"
              a="la zona de socios"
              user={{ name: "Ainhoa", isSocio: true }}
              sinMenu
            />
          </Muestra>
          {/* Con contain, lo que es fijo en la página se queda dentro de la muestra. */}
          {[true, false].map((junta) => (
            <Muestra key={String(junta)} titulo={`Menú flotante, ${junta ? "junta" : "socio"}`} origen="src/components/Menu.tsx">
              <div style={{ contain: "layout", height: "24rem" }}>
                <Menu esJunta={junta} />
              </div>
            </Muestra>
          ))}
          <Muestra titulo="Pie" origen="igual en todas las páginas">
            <footer className={inicio.footer}>© {anio} Asociación Valinor Elkartea</footer>
          </Muestra>
        </Seccion>

        <Seccion id="bloques">
          <Muestra titulo="Carné y opciones" origen="src/app/socios/page.tsx">
            <div className={socios.content}>
              <div className={socios.carne}>
                <Carne nombre="Ainhoa" isSocio esJunta />
              </div>
              <nav className={socios.menu} aria-label="Menú de socios">
                {([
                  ["actividad", "Registrar actividad"],
                  ["invitado", "Registrar invitado"],
                  ["reserva", "Reservar sala"],
                  ["buscar", "Buscar actividades"],
                ] as const).map(([icono, texto]) => (
                  <Link key={icono} href="/socios" className={socios.opcion}>
                    <Icono nombre={icono} />
                    {texto}
                  </Link>
                ))}
              </nav>
            </div>
          </Muestra>
          <Muestra titulo="Socios, sin sesión" origen="src/app/socios/page.tsx">
            {/* minHeight: en su página ocupa la pantalla entera. */}
            <div className={socios.wrapper} style={{ minHeight: 0 }}>
              <div className={socios.card}>
                <h1 className={socios.title}>Zona de socios</h1>
                <p className={socios.text}>Inicia sesión con tu cuenta de Discord para entrar.</p>
                <Link href="/" className={claseBoton("secundario")}><Flecha atras />Volver al inicio</Link>
              </div>
            </div>
          </Muestra>
          <Muestra titulo="No socio" origen="src/app/no-socio/page.tsx">
            <div className={noSocio.content}>
              <div className={noSocio.card}>
                <h1 className={noSocio.title}>Todavía no eres socio</h1>
                <p className={noSocio.text}>
                  Inicia sesión y comprobaremos si tienes el rol <strong>Socio</strong>.
                </p>
                <div className={noSocio.actions}>
                  <BotonDiscord />
                  <Link href="/" className={claseBoton("secundario")}><Flecha atras />Volver al inicio</Link>
                </div>
                <p className={noSocio.help}>
                  ¿Crees que es un error? Habla con un administrador del servidor.
                </p>
              </div>
            </div>
          </Muestra>
        </Seccion>

        <Seccion id="filtros">
          <Muestra titulo="Filtros de actividades" origen="src/app/socios/actividades/page.tsx">
            <form className={actividades.filtros}>
              <div className={estilosCampo.campo}>
                <label className={estilosCampo.etiqueta} htmlFor="ui-tipo">Tipo</label>
                <span className={estilosCampo.lista}>
                  <select id="ui-tipo" className={estilosCampo.control}>
                    <option>Todos</option>
                    {TIPOS_ACTIVIDAD.map((t) => <option key={t.valor}>{t.etiqueta}</option>)}
                  </select>
                </span>
              </div>
              <div className={estilosCampo.campo}>
                <label className={estilosCampo.etiqueta} htmlFor="ui-desde">Desde</label>
                <input id="ui-desde" type="date" className={estilosCampo.control} />
              </div>
              <div className={estilosCampo.campo}>
                <label className={estilosCampo.etiqueta} htmlFor="ui-hasta">Hasta</label>
                <input id="ui-hasta" type="date" className={estilosCampo.control} />
              </div>
              <div className={actividades.filtroAcciones}>
                <button type="submit" className={claseBoton("principal")}>Filtrar</button>
                <a href="/socios/actividades" className={claseBoton("secundario")}>Limpiar</a>
              </div>
            </form>
          </Muestra>
          <Muestra titulo="Día y vista de reservas" origen="src/components/SelectorDia.tsx · CambioVista.tsx">
            <div className={styles.pila}>
              <SelectorDia dia="2026-11-15" anterior="?dia=2026-11-14" siguiente="?dia=2026-11-16" />
              <div className={styles.fila}>
                <CambioVista calendario={false} agendaHref="?" calendarioHref="?vista=calendario" />
              </div>
            </div>
          </Muestra>
          <Muestra titulo="Listas vacías" origen="actividades · reservas · invitados · admisiones">
            <div className={styles.pila}>
              <p className={actividades.vacio}>Ninguna actividad coincide con esos filtros.</p>
              <AgendaReservas reservas={[]} />
              <p className={invitados.vacio}>Todavía no se ha dado de alta a ningún invitado.</p>
              <p className={admisiones.vacio}>No hay solicitudes pendientes de admisión.</p>
            </div>
          </Muestra>
        </Seccion>

        <Seccion id="listados">
          <Muestra titulo="Reservas: agenda" origen="src/components/AgendaReservas.tsx">
            <AgendaReservas reservas={RESERVAS} />
          </Muestra>
          <Muestra titulo="Reservas: calendario" origen="src/components/CalendarioReservas.tsx">
            <CalendarioReservas reservas={RESERVAS} />
          </Muestra>
          <Muestra titulo="Histórico de actividades" origen="src/app/socios/actividades/page.tsx">
            <p className={actividades.contador}>2 actividades</p>
            <ul className={actividades.lista}>
              <TarjetaActividad nombre="Tarde de juegos de mesa" tipo="JUEGOS_MESA" verbo="Registrada">
                <div className={actividades.participantes}>
                  <p>
                    <span className={actividades.participantesLabel}>Socios (2)</span>
                    Ainhoa, Beñat
                  </p>
                  <p>
                    <span className={actividades.participantesLabel}>Invitados (1)</span>
                    Invitado Ejemplo (00000001R)
                  </p>
                </div>
              </TarjetaActividad>
              <TarjetaActividad nombre="Limpieza trimestral" tipo="LIMPIEZA" verbo="Registrada">
                <div className={actividades.participantes}>
                  <p className={actividades.sinParticipantes}>Sin participantes apuntados</p>
                </div>
              </TarjetaActividad>
            </ul>
          </Muestra>
          <Muestra titulo="Actividades abiertas" origen="src/app/socios/actividades/abiertas/page.tsx" sinUso>
            <ul className={actividades.lista}>
              <ActividadAbierta nombre="Campaña de rol" tipo="ROL" apuntados={["Ainhoa", "Beñat"]} tope={5} yo />
              <ActividadAbierta nombre="Liga de wargames" tipo="WARGAME" apuntados={["Carla", "Diego"]} tope={2} />
              <ActividadAbierta nombre="Taller de pintura" tipo="TALLER" apuntados={[]} tope={null} />
            </ul>
          </Muestra>
          <Muestra titulo="Tabla de invitados" origen="src/app/socios/invitados/listado/page.tsx">
            <p className={invitados.contador}>2 invitados</p>
            <div className={invitados.tablaEnvoltura}>
              <table className={invitados.tabla}>
                <thead>
                  <tr><th scope="col">DNI/NIE</th><th scope="col">Nombre completo</th></tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={invitados.dni}>00000001R</td>
                    <td className={invitados.nombre}>Invitada Ejemplo Uno</td>
                  </tr>
                  <tr>
                    <td className={invitados.dni}>00000002W</td>
                    <td className={invitados.nombre}>Invitado Ejemplo Dos</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Muestra>
        </Seccion>

        <Seccion id="admisiones">
          {(
            [
              ["Se puede votar", solicitud("ui-votar", "PENDIENTE", 0), true, false],
              ["Ya has votado", solicitud("ui-votada", "PENDIENTE", 2), true, true],
              ["Rechazada, reactivable", solicitud("ui-rechazada", "RECHAZADA", 3), false, false],
            ] as [string, SolicitudVisible, boolean, boolean][]
          ).map(([titulo, datos, puedeVotar, yaVotado]) => (
            <Muestra key={titulo} titulo={titulo} origen="src/components/TarjetaAdmision.tsx" sinUso>
              <TarjetaAdmision
                solicitud={datos}
                puedeVotar={puedeVotar}
                yaVotado={yaVotado}
                esJunta
                votosParaRechazar={3}
              />
            </Muestra>
          ))}
          <Muestra titulo="Mensajes del voto" origen="src/components/tarjeta-admision.module.css" sinUso>
            <div className={styles.pila}>
              <p className={tarjetaAdmision.msgError}>Escribe el motivo del voto.</p>
              <p className={tarjetaAdmision.msgOk}>Voto registrado.</p>
            </div>
          </Muestra>
        </Seccion>

        <Seccion id="formularios">
          <Formularios />
        </Seccion>

        <Seccion id="estados">
          <Muestra titulo="Guardado" origen="src/components/Hecho.tsx">
            <Hecho
              titulo="Reserva hecha"
              nombre="Torneo de Magic"
              dia="2026-11-15"
              acciones={
                <>
                  <Link href="/socios/reservas" className={claseBoton("principal")}>Ver las reservas del día<Flecha /></Link>
                  <Link href="/socios/reservas/nueva" className={claseBoton("secundario")}>Reservar otro hueco</Link>
                </>
              }
            >
              17:00 – 21:00 · Sala grande
            </Hecho>
          </Muestra>
          {FORMULARIOS_CSS.map(({ nombre, s }) => (
            <Muestra key={nombre} titulo={`Formulario de ${nombre}`} origen={`src/components/formulario-${nombre}.module.css`}>
              <div className={styles.pila}>
                <div className={s.form}>
                  <p className={s.formError}>No se ha podido guardar. Revisa los campos marcados.</p>
                  <fieldset className={s.fieldset}>
                    <legend className={s.legend}>Campos con error</legend>
                    <div className={s.row}>
                      <div className={estilosCampo.campo}>
                        <label className={estilosCampo.etiqueta} htmlFor={`ui-${nombre}-texto`}>Nombre</label>
                        <input id={`ui-${nombre}-texto`} className={estilosCampo.control} defaultValue="A" aria-invalid />
                        <p className={estilosCampo.error}>Escribe al menos 3 caracteres.</p>
                      </div>
                      <div className={estilosCampo.campo}>
                        <label className={estilosCampo.etiqueta} htmlFor={`ui-${nombre}-lista`}>Tipo</label>
                        <span className={estilosCampo.lista}>
                          <select id={`ui-${nombre}-lista`} className={estilosCampo.control} aria-invalid>
                            <option>-- Selecciona una opción --</option>
                          </select>
                        </span>
                        <p className={estilosCampo.error}>Elige una opción.</p>
                      </div>
                    </div>
                  </fieldset>
                </div>
              </div>
            </Muestra>
          ))}
        </Seccion>
      </main>
    </div>
  );
}
