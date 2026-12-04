# Sistema de Gestión para Taller de Motos y Repuestos – Cliente React

Aplicación web desarrollada en React + Vite que consume la API **TallerMotosAPI** (ASP.NET Core Minimal API + SQLite).

## Módulos y funcionalidades implementadas
* **Autenticación y Roles:** Control de acceso diferenciado para **Administrador** (gestión completa) y **Mecánico** (consulta y actualización de trabajos e inventario utilizado).
* **Clientes:** Registro, consulta, edición y eliminación de clientes.
* **Motocicletas:** Administración de motocicletas asociadas a clientes y consulta de **historial cronológico de reparaciones** por vehículo.
* **Órdenes de Reparación:** Gestión de trabajos con estados definidos (`Pendiente`, `En proceso`, `Lista`, `Entregada`), búsqueda por cliente/placa/estado y asignación de **repuestos utilizados** con descuento automático de stock.
* **Repuestos (Inventario):** Control de existencias, códigos y precios de repuestos disponibles.

## Requisitos mínimos para ejecutar
* **Node.js** (v18 o superior) y `npm`.
* **.NET SDK 8.0** o superior *(únicamente si desea ejecutar la API de forma local)*.

## Ejecución local

### 1. Descargar y levantar el Frontend
```bash
git clone [https://github.com/FakingShow/TallerMotosFrontend.git](https://github.com/FakingShow/TallerMotosFrontend.git)
cd TallerMotosFrontend
npm install
npm run dev
