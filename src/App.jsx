import { useState } from "react";
import Login from "./Login.jsx";
import Clientes from "./Clientes.jsx";
import CrudEntidad from "./CrudEntidad.jsx";
import { ENTIDADES } from "./entidades.js";
import "./tabs.css";

const TABS = [
  { id: "clientes", label: "Clientes", soloAdmin: true },
  { id: "motocicletas", label: "Motocicletas", soloAdmin: false },
  { id: "reparaciones", label: "Reparaciones", soloAdmin: false },
  { id: "repuestos", label: "Repuestos", soloAdmin: false },
];

export default function App() {
  const [sesion, setSesion] = useState(null); // { usuario, rol }
  const [tab, setTab] = useState("clientes");

  function iniciarSesion(datos) {
    setSesion(datos);
    // Si entra un Mecánico, lo llevamos directo a Reparaciones
    setTab(datos.rol === "Mecanico" ? "reparaciones" : "clientes");
  }

  if (!sesion) return <Login onLogin={iniciarSesion} />;

  const esMecanico = sesion.rol === "Mecanico";
  const tabsVisibles = TABS.filter((t) => !esMecanico || !t.soloAdmin);

  return (
    <>
      <header className="top">
        <h1>Taller de Motos</h1>
        <div>
          <span>{sesion.usuario} ({sesion.rol})</span>
          <button className="ghost" onClick={() => setSesion(null)}>Cerrar sesión</button>
        </div>
      </header>
      <nav className="tabs">
        {tabsVisibles.map((t) => (
          <button
            key={t.id}
            className="tab"
            aria-current={tab === t.id ? "page" : undefined}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>
      {tab === "clientes" ? (
        <Clientes />
      ) : (
        <CrudEntidad key={tab} config={ENTIDADES[tab]} rol={sesion.rol} />
      )}
    </>
  );
}