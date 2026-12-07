# Bitácora

Cada paso explica **qué se tocó, dónde y el concepto detrás**, para poder
contarlo en una entrevista. Va de lo más viejo a lo más nuevo.

---

## Etapa 1 · Paso 1: monorepo con npm workspaces

**Qué se hizo**

- `package.json` (raíz): ahora declara `"workspaces": ["packages/*", "apps/*"]`
  y sus scripts (`typecheck`, `test`, `build`) corren en todos los proyectos.
- `tsconfig.base.json`: es el viejo `tsconfig.json`, renombrado. Tiene toda la
  configuración estricta y cada proyecto la *hereda* con `"extends"`.
- `packages/shared/`: paquete `@radar/shared` con los esquemas de una oferta
  (`src/job.ts`).
- `apps/api/`: paquete `@radar/api`; el viejo `src/index.ts` se movió acá.
- `.gitattributes`: fuerza fin de línea LF para que Windows no ensucie los
  diffs.

**Conceptos**

- **Monorepo y workspaces.** Un solo repositorio con varios proyectos. npm crea
  un acceso directo en `node_modules/@radar/shared` que apunta a
  `packages/shared`, así la API importa `from "@radar/shared"` como si fuera
  una biblioteca publicada, pero usa el código local. Si cambia un tipo
  compartido, el error aparece en todos los proyectos a la vez.
- **Zod: un esquema, dos usos.** `JobInputSchema` describe cómo es una oferta
  válida. Sirve para *validar* datos reales cuando el programa corre
  (`JobInputSchema.parse(dato)` falla si algo no cumple) y para *generar el
  tipo* de TypeScript (`type JobInput = z.infer<typeof JobInputSchema>`), sin
  escribir la misma forma dos veces. TypeScript solo controla mientras
  programás; Zod controla lo que llega de afuera.
- **`z.enum` en vez de `enum`.** Los valores fijos (seniority, modalidad) son
  listas de strings. No se usa el `enum` de TypeScript porque Node no lo puede
  ejecutar sin compilar (ver abajo).
- **`.refine`.** Agrega una regla que mira varios campos juntos: el sueldo
  mínimo no puede ser mayor que el máximo.
- **TypeScript sin compilar en desarrollo.** Node 24 ejecuta `.ts` borrando las
  anotaciones de tipo (*type stripping*). Por eso:
  - los imports relativos llevan `.ts` (`from "./job.ts"`), y al compilar `tsc`
    los cambia a `.js` (`rewriteRelativeImportExtensions`);
  - `erasableSyntaxOnly` prohíbe la sintaxis que no se puede simplemente
    borrar, como `enum`.

**Cómo se verifica**

```powershell
npm run typecheck
node apps/api/src/index.ts
```

El segundo comando imprime las fuentes habilitadas leídas desde
`@radar/shared`: prueba que la API ya usa el paquete compartido.

**Pregunta de entrevista:** *¿Por qué un monorepo?* Porque la web, la app y la
API comparten tipos y validaciones; en repos separados habría que publicar ese
paquete o copiarlo, y se desincronizan.
