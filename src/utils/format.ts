// Porcentaje con coma decimal (33,3 %), como el resto de la interfaz en es-AR.
export const percent = (n: number) => `${n.toLocaleString("es-AR", { maximumFractionDigits: 1 })}%`;
