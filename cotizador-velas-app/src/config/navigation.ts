export const appNavigation = [
  {
    path: "/",
    label: "Cotizador",
    icon: "Calculator",
    purpose: "Prepara pedidos con uno o varios modelos.",
  },
  {
    path: "/modelos",
    label: "Modelos",
    icon: "Shapes",
    purpose: "Configura recetas, lotes y fotografías.",
  },
  {
    path: "/insumos",
    label: "Insumos",
    icon: "Package",
    purpose: "Mantén las compras y sus costos unitarios.",
  },
  {
    path: "/mayoreo-equilibrio",
    label: "Mayoreo y equilibrio",
    icon: "ChartNoAxesCombined",
    purpose: "Ajusta tarifas, gastos, mezcla y metas.",
  },
  {
    path: "/resumen",
    label: "Resumen",
    icon: "ChartPie",
    purpose: "Compara costos y explora márgenes.",
  },
  {
    path: "/cotizaciones",
    label: "Cotizaciones",
    icon: "History",
    purpose: "Consulta propuestas guardadas y sus estados.",
  },
  {
    path: "/compras",
    label: "Lista de compras",
    icon: "ShoppingBag",
    purpose: "Calcula materiales, paquetes y desembolso para producir.",
  },
  {
    path: "/clientes",
    label: "Clientes",
    icon: "Users",
    purpose: "Registra contactos y consulta sus cotizaciones.",
  },
  {
    path: "/parametros",
    label: "Parámetros",
    icon: "Settings",
    purpose: "Configura tu negocio y respalda los datos.",
  },
  {
    path: "/manual",
    label: "Manual de uso",
    icon: "BookOpen",
    purpose: "Consulta, busca e imprime esta guía.",
  },
] as const;
