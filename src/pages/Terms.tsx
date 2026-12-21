export default function Terms() {
  return (
    <div className="container" style={{ padding: "24px 0" }}>
      <div className="card">
        <h1>Términos y privacidad</h1>
        <p className="muted">
          Solucion.ar es un proyecto académico de demostración (Trabajo Final de Ingeniería, UAI). No tiene uso comercial.
        </p>

        <h2>Uso de la plataforma</h2>
        <ul>
          <li>Solucion.ar conecta a clientes con proveedores de servicios. El acuerdo del trabajo es entre ambos.</li>
          <li>Cada persona es responsable de la información que publica: servicios, precios, horarios y reseñas.</li>
          <li>Se puede bloquear una cuenta si se usa de forma indebida.</li>
        </ul>

        <h2>Pagos y reembolsos</h2>
        <ul>
          <li>Los pagos son simulados: no se cobra dinero real ni se piden datos de tarjetas reales.</li>
          <li>El pago se registra al reservar.</li>
          <li>Si el proveedor rechaza o cancela la reserva, el pago se marca como devuelto (también de forma simulada).</li>
          <li>Si cancela el cliente antes de que el proveedor acepte la reserva, el pago también se marca como devuelto. Si ya estaba aceptada, no se devuelve: el proveedor recibe el importe menos la comisión. El dinero de un pago queda retenido hasta que el trabajo se completa.</li>
        </ul>

        <h2>Datos personales</h2>
        <ul>
          <li>Guardamos tu nombre, correo, contraseña (cifrada), reservas, pagos simulados, reseñas y favoritos.</li>
          <li>Las acciones importantes se registran en una auditoría interna que solo ven los administradores.</li>
          <li>La sesión se guarda en el navegador (almacenamiento local). La aplicación no usa cookies propias.</li>
          <li>No compartimos tus datos con terceros. Si el chat de soporte (Crisp) está activo, ese servicio externo trata lo que escribas ahí.</li>
        </ul>

        <h2>Contacto</h2>
        <p>Para consultas escribinos a support@solucion.ar.</p>
      </div>
    </div>
  );
}
