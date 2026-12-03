import { Fragment, useEffect, useState } from "react";
import {
  listar,
  obtener,
  crear,
  actualizar,
  eliminar,
  listarClientes,
  obtenerHistorialMoto,
  listarRepuestosReparacion,
  agregarRepuestoReparacion,
  quitarRepuestoReparacion,
} from "./api.js";
import { ESTADOS_REPARACION } from "./entidades.js";

// Misma estructura y clases CSS que Clientes.jsx, dirigida por configuración.
export default function CrudEntidad({ config, rol = "Administrador" }) {
  const { recurso, singular, plural, fem, etiqueta, campos } = config;
  const Sing = singular[0].toUpperCase() + singular.slice(1);
  const art = fem ? "La" : "El";
  const fin = fem ? "a" : "o";
  const esMecanico = rol === "Mecanico";

  const vacio = () =>
    Object.fromEntries(campos.map((c) => [c.name, c.defecto ? c.defecto() : ""]));

  const [items, setItems] = useState([]);
  const [form, setForm] = useState(vacio);
  const [editandoId, setEditandoId] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [encontrado, setEncontrado] = useState(null);
  const [msg, setMsg] = useState(null);

  // Datos extra para filtros y relaciones (reparaciones e historial)
  const [clientes, setClientes] = useState([]);
  const [motos, setMotos] = useState([]);
  const [repuestosInv, setRepuestosInv] = useState([]);
  const [filtroTexto, setFiltroTexto] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("Todos");

  // Estados para Historial de una motocicleta
  const [motoHistorial, setMotoHistorial] = useState(null);
  const [historialLista, setHistorialLista] = useState([]);

  // Estados para Repuestos utilizados en una reparación
  const [repSeleccionada, setRepSeleccionada] = useState(null);
  const [repuestosUsados, setRepuestosUsados] = useState([]);
  const [repuestoIdInput, setRepuestoIdInput] = useState("");
  const [cantidadInput, setCantidadInput] = useState("1");

  const ok = (texto) => setMsg({ tipo: "ok", texto });
  const fallo = (texto) => setMsg({ tipo: "error", texto });

  async function cargar() {
    try {
      setItems(await listar(recurso));
      // Si estamos en reparaciones, cargamos clientes, motos y repuestos para filtrar y asociar
      if (recurso === "reparaciones") {
        const [cList, mList, rList] = await Promise.all([
          listarClientes(),
          listar("motocicletas"),
          listar("repuestos"),
        ]);
        setClientes(cList);
        setMotos(mList);
        setRepuestosInv(rList);
      }
    } catch (err) {
      fallo(err.message);
    }
  }
  useEffect(() => { cargar(); }, []);

  const mostrar = (c, v) => {
    if (v === null || v === undefined) return "";
    if (c.tipo === "fechahora") {
      const d = new Date(v);
      return isNaN(d) ? String(v) : d.toLocaleString();
    }
    return String(v);
  };

  function construir() {
    const datos = {};
    for (const c of campos) {
      const v = String(form[c.name] ?? "").trim();
      if (!v) return { error: `Complete el campo "${c.label}".` };
      if (c.tipo === "entero") {
        if (!/^-?\d+$/.test(v)) return { error: `"${c.label}" debe ser un número entero.` };
        datos[c.name] = Number(v);
      } else if (c.tipo === "decimal") {
        const n = Number(v.replace(",", "."));
        if (!Number.isFinite(n) || n < 0) return { error: `"${c.label}" debe ser un número válido (0 o mayor).` };
        datos[c.name] = n;
      } else if (c.tipo === "fechahora") {
        datos[c.name] = v.length === 16 ? v + ":00" : v;
      } else {
        datos[c.name] = v;
      }
    }
    return { datos };
  }

  async function buscar(e) {
    e.preventDefault();
    setEncontrado(null);
    if (!/^\d+$/.test(busqueda.trim())) return fallo("Ingrese un identificador numérico.");
    try {
      setEncontrado(await obtener(recurso, busqueda.trim()));
      setMsg(null);
    } catch (err) {
      fallo(err.status === 404 ? `No existe ${fem ? "una" : "un"} ${singular} con el identificador ${busqueda}.` : err.message);
    }
  }

  async function guardar(e) {
    e.preventDefault();
    const { datos, error } = construir();
    if (error) return fallo(error);
    try {
      if (editandoId) {
        await actualizar(recurso, editandoId, datos);
        ok(`${Sing} actualizad${fin} correctamente.`);
      } else {
        await crear(recurso, datos);
        ok(`${Sing} agregad${fin} correctamente.`);
      }
      cancelar();
      setEncontrado(null);
      cargar();
    } catch (err) {
      fallo(err.status === 404 ? `${art} ${singular} ya no existe.` : err.message);
    }
  }

  function editar(r) {
    setEditandoId(r.id);
    setForm(Object.fromEntries(campos.map((c) => [
      c.name,
      c.tipo === "fechahora" ? String(r[c.name] ?? "").slice(0, 16) : String(r[c.name] ?? ""),
    ])));
    setMsg(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelar() {
    setEditandoId(null);
    setForm(vacio());
  }

  async function borrar(r) {
    if (!window.confirm(`¿Eliminar ${fem ? "la" : "el"} ${singular} "${etiqueta(r)}"? Esta acción no se puede deshacer.`)) return;
    try {
      await eliminar(recurso, r.id);
      ok(`${Sing} eliminad${fin} correctamente.`);
      if (editandoId === r.id) cancelar();
      setEncontrado(null);
      cargar();
    } catch (err) {
      fallo(err.status === 404 ? `${art} ${singular} ya no existe.` : err.message);
      cargar();
    }
  }

  // --- FUNCIONES DE HISTORIAL DE MOTOCICLETA ---
  async function verHistorial(moto) {
    try {
      const lista = await obtenerHistorialMoto(moto.id);
      setMotoHistorial(moto);
      setHistorialLista(lista);
      setMsg(null);
    } catch (err) {
      fallo(err.message);
    }
  }

  // --- FUNCIONES DE REPUESTOS EN REPARACIÓN ---
  async function abrirRepuestos(reparacion) {
    try {
      const usados = await listarRepuestosReparacion(reparacion.id);
      setRepSeleccionada(reparacion);
      setRepuestosUsados(usados);
      setRepuestoIdInput("");
      setCantidadInput("1");
      setMsg(null);
    } catch (err) {
      fallo(err.message);
    }
  }

  async function guardarRepuestoEnReparacion(e) {
    e.preventDefault();
    if (!repuestoIdInput) return fallo("Seleccione un repuesto del inventario.");
    if (Number(cantidadInput) <= 0) return fallo("La cantidad debe ser mayor a 0.");
    try {
      await agregarRepuestoReparacion(repSeleccionada.id, repuestoIdInput, cantidadInput);
      ok("Repuesto agregado a la reparación y stock actualizado.");
      setRepuestosUsados(await listarRepuestosReparacion(repSeleccionada.id));
      setRepuestosInv(await listar("repuestos"));
      setRepuestoIdInput("");
      setCantidadInput("1");
    } catch (err) {
      fallo(err.message);
    }
  }

  async function eliminarRepuestoDeReparacion(registroId) {
    try {
      await quitarRepuestoReparacion(registroId);
      ok("Repuesto quitado y stock devuelto al inventario.");
      setRepuestosUsados(await listarRepuestosReparacion(repSeleccionada.id));
      setRepuestosInv(await listar("repuestos"));
    } catch (err) {
      fallo(err.message);
    }
  }

  // Filtrado de reparaciones por cliente, motocicleta o estado
  const itemsFiltrados = items.filter((r) => {
    if (recurso !== "reparaciones") return true;
    if (filtroEstado !== "Todos" && r.estado !== filtroEstado) return false;
    const q = filtroTexto.trim().toLowerCase();
    if (!q) return true;

    const moto = motos.find((m) => m.id === r.motocicletaId);
    const cliente = moto ? clientes.find((c) => c.id === moto.clienteId) : null;
    const textoMoto = moto ? `${moto.placa} ${moto.marca} ${moto.modelo}`.toLowerCase() : "";
    const textoCliente = cliente ? cliente.nombre.toLowerCase() : "";

    return (
      String(r.descripcion || "").toLowerCase().includes(q) ||
      String(r.estado || "").toLowerCase().includes(q) ||
      textoMoto.includes(q) ||
      textoCliente.includes(q)
    );
  });

  const cambio = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });
  const inputType = (c) => (c.tipo === "fechahora" ? "datetime-local" : "text");

  // El mecánico puede consultar repuestos, pero no crear/editar inventario
  const ocultarFormulario = esMecanico && recurso === "repuestos";

  return (
    <main className="grid">
      {msg && <p className={`msg ${msg.tipo} full`}>{msg.texto}</p>}

      {!ocultarFormulario && (
        <section className="panel">
          <h2>{editandoId ? `Editar ${singular} #${editandoId}` : `Agregar ${singular}`}</h2>
          <form onSubmit={guardar}>
            {campos.map((c) => (
              <label key={c.name}>{c.label}
                {c.tipo === "select" ? (
                  <select value={form[c.name]} onChange={cambio(c.name)}>
                    {c.opciones.map((op) => (
                      <option key={op} value={op}>{op}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={inputType(c)}
                    inputMode={c.tipo === "entero" ? "numeric" : c.tipo === "decimal" ? "decimal" : undefined}
                    value={form[c.name]}
                    onChange={cambio(c.name)}
                  />
                )}
              </label>
            ))}
            <div className="row">
              <button>{editandoId ? "Guardar cambios" : "Agregar"}</button>
              {editandoId && <button type="button" className="ghost" onClick={cancelar}>Cancelar</button>}
            </div>
          </form>
        </section>
      )}

      <section className="panel">
        <h2>Consultar por identificador</h2>
        <form onSubmit={buscar} className="row">
          <input placeholder="Ej: 1" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          <button>Buscar</button>
        </form>
        {encontrado && (
          <dl className="resultado">
            <dt>ID</dt><dd>{encontrado.id}</dd>
            {campos.map((c) => (
              <Fragment key={c.name}>
                <dt>{c.label}</dt><dd>{mostrar(c, encontrado[c.name])}</dd>
              </Fragment>
            ))}
          </dl>
        )}
      </section>

      {/* PANEL EXTRA: HISTORIAL DE REPARACIONES DE UNA MOTOCICLETA */}
      {recurso === "motocicletas" && motoHistorial && (
        <section className="panel full">
          <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
            <h2>Historial de reparaciones: {motoHistorial.placa} ({motoHistorial.marca} {motoHistorial.modelo})</h2>
            <button type="button" className="ghost" onClick={() => setMotoHistorial(null)}>Cerrar historial</button>
          </div>
          {historialLista.length === 0 ? (
            <p className="sub">Esta motocicleta aún no tiene reparaciones registradas.</p>
          ) : (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Descripción</th>
                    <th>Estado</th>
                    <th>Costo</th>
                    <th>Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {historialLista.map((h) => (
                    <tr key={h.id}>
                      <td>{h.id}</td>
                      <td>{h.descripcion}</td>
                      <td>{h.estado}</td>
                      <td>{h.costo}</td>
                      <td>{new Date(h.fecha).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* PANEL EXTRA: REPUESTOS UTILIZADOS EN UNA REPARACIÓN */}
      {recurso === "reparaciones" && repSeleccionada && (
        <section className="panel full">
          <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
            <h2>Repuestos usados en Reparación #{repSeleccionada.id} ({repSeleccionada.descripcion})</h2>
            <button type="button" className="ghost" onClick={() => setRepSeleccionada(null)}>Cerrar</button>
          </div>

          <form onSubmit={guardarRepuestoEnReparacion} className="row" style={{ marginBottom: "1rem" }}>
            <select value={repuestoIdInput} onChange={(e) => setRepuestoIdInput(e.target.value)}>
              <option value="">-- Seleccione un repuesto disponible --</option>
              {repuestosInv.map((rep) => (
                <option key={rep.id} value={rep.id} disabled={rep.stock <= 0}>
                  {rep.nombre} ({rep.codigo}) - Stock: {rep.stock} - ₡{rep.precio}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              style={{ maxWidth: "100px" }}
              value={cantidadInput}
              onChange={(e) => setCantidadInput(e.target.value)}
              placeholder="Cant."
            />
            <button>Agregar repuesto</button>
          </form>

          {repuestosUsados.length === 0 ? (
            <p className="sub">No se han registrado repuestos en esta reparación.</p>
          ) : (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Repuesto</th>
                    <th>Código</th>
                    <th>Cantidad</th>
                    <th>Precio Unit.</th>
                    <th>Subtotal</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {repuestosUsados.map((u) => (
                    <tr key={u.id}>
                      <td>{u.nombreRepuesto}</td>
                      <td>{u.codigoRepuesto}</td>
                      <td>{u.cantidad}</td>
                      <td>{u.precioUnitario}</td>
                      <td>{u.subtotal}</td>
                      <td className="acciones">
                        <button className="danger" onClick={() => eliminarRepuestoDeReparacion(u.id)}>Quitar</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <section className="panel full">
        <h2>{plural[0].toUpperCase() + plural.slice(1)} registrad{fin}s</h2>

        {/* FILTROS DE BÚSQUEDA PARA REPARACIONES */}
        {recurso === "reparaciones" && (
          <div className="row" style={{ marginBottom: "1rem" }}>
            <input
              placeholder="Buscar por cliente, placa de moto o descripción..."
              value={filtroTexto}
              onChange={(e) => setFiltroTexto(e.target.value)}
            />
            <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
              <option value="Todos">Todos los estados</option>
              {ESTADOS_REPARACION.map((est) => (
                <option key={est} value={est}>{est}</option>
              ))}
            </select>
          </div>
        )}

        {itemsFiltrados.length === 0 ? (
          <p className="sub">No hay {plural} que coincidan con la búsqueda.</p>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  {campos.map((c) => <th key={c.name}>{c.label}</th>)}
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {itemsFiltrados.map((r) => (
                  <tr key={r.id}>
                    <td>{r.id}</td>
                    {campos.map((c) => <td key={c.name}>{mostrar(c, r[c.name])}</td>)}
                    <td className="acciones">
                      {recurso === "motocicletas" && (
                        <button className="ghost" onClick={() => verHistorial(r)}>Historial</button>
                      )}
                      {recurso === "reparaciones" && (
                        <button className="ghost" onClick={() => abrirRepuestos(r)}>Repuestos</button>
                      )}
                      {!(esMecanico && recurso === "repuestos") && (
                        <button className="ghost" onClick={() => editar(r)}>Editar</button>
                      )}
                      {!esMecanico && (
                        <button className="danger" onClick={() => borrar(r)}>Eliminar</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}