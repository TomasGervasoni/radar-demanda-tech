// Variables públicas de Expo: se declaran para poder leerlas con punto (process.env.X),
// que es la única forma en que Expo las reemplaza al empaquetar.
declare namespace NodeJS {
  interface ProcessEnv {
    readonly EXPO_PUBLIC_API_URL?: string;
    readonly EXPO_PUBLIC_DONATE_URL?: string;
  }
}
