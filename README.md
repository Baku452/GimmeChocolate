# GimmeChocolate

App para Android e iOS con una sala privada de Navidad. Los avatares en pixel art muestran el aporte de cada invitado. El organizador ve las cantidades de panetón y chocolate caliente y el presupuesto de compra en soles.

## Ejecutar la demo

Para probar la demo directamente en un Android de 64 bits ARM, instala [GimmeChocolate-demo-android.apk](GimmeChocolate-demo-android.apk). Es un paquete local de prueba con datos de ejemplo.

Usa Node 22.13 o posterior de la rama 22, o Node 24.3 o posterior de la rama 24. Si tienes nvm, `nvm use` carga la versión indicada en `.nvmrc`.

```sh
npm ci
npm start
```

Abre el QR con Expo Go compatible con SDK 58 o usa un dispositivo de desarrollo. Para revisar en el navegador de la laptop, ejecuta `npm run web`. La demo viene activada si dejas Firebase sin configurar. Guarda cambios en este dispositivo.

Para simular un invitado, abre **Mi perfil** y elige a Diego. Su avatar aparece al entrar. Prueba editar el aporte o registrar el consumo, y vuelve a Valeria para revisar el panel de organización. También puedes agregar un invitado de prueba desde **Invitar**.

Una vez en la sala, toca tu avatar en la esquina superior derecha y elige **Cambiar avatar**. Selecciona **Femenino** o **Masculino** y pulsa **Guardar**. Se conservan tu lugar en la sala, tu aporte y tu consumo.

## Activar la sala compartida

1. Crea un proyecto en Firebase en el plan **Spark**, habilita Authentication con correo y contraseña y una base **Cloud Firestore Standard**. Agrega una app de tipo web al proyecto para obtener los identificadores del SDK JavaScript usado por Expo.
2. Copia [.env.example](.env.example) a `.env.local` y completa las cuatro variables `EXPO_PUBLIC_FIREBASE_*`. El ID predeterminado de la reunión es `navidad`. Puedes definir `EXPO_PUBLIC_INSTALL_URL` para incluir un enlace de descarga en los mensajes que comparte el organizador.
3. Publica las reglas con `npx firebase-tools deploy --only firestore:rules --project TU_PROJECT_ID` después de iniciar sesión en Firebase CLI. Las reglas bloquean lecturas y escrituras fuera de los permisos de cada invitación.
4. Reinicia Expo, crea la cuenta del organizador y verifica su correo. En la consola de Firebase copia el UID de esa cuenta desde Authentication. En Firestore crea el documento `eventos/navidad` con estos campos.

   | Campo | Tipo | Valor de ejemplo |
   | --- | --- | --- |
   | `ownerUid` | string | UID de la cuenta organizadora |
   | `title` | string | Sala de Navidad |
   | `dateLabel` | string | Jueves 24 de diciembre |
   | `timeLabel` | string | 8:00 p. m. |
   | `location` | string | Casa de la abuela |
   | `notes` | string | Confirma la dirección con el organizador. |
   | `plan` | null | null |

5. En la app, toca **Revisar acceso** si aparece la pantalla de invitación pendiente. Agrega invitados en **Organización** y comparte las invitaciones desde sus fichas. Para que el organizador también tenga avatar y pueda registrar consumo, agrega su mismo correo a la lista. Los invitados crean su cuenta con la dirección invitada y verifican el correo.

Los globos de aportes se comparten dentro de la sala. Cada invitado y el organizador pueden leer su estimación de consumo. La lista privada y el presupuesto completo están reservados al organizador. La app deja editar las cantidades antes de la reunión, con un límite de 99 por producto para cada invitación.

## Plan de compras

En **Organización → Editar precios y receta**, ajusta el rendimiento del panetón, las cantidades de la receta, los formatos de compra y sus precios. La receta inicial usa 100 ml de leche evaporada y 15 g de chocolate para taza por cada taza de 200 ml. Los precios de referencia provienen de Tottus Perú y Super día. El panel suma las respuestas activas, calcula cuántos envases enteros hacen falta y multiplica por el precio por envase. En **Mi aporte**, los invitados eligen las cantidades de insumos que llevarán. El panel compara las barras ofrecidas con las necesarias para la reunión. El presupuesto representa el costo total de los productos.

## Verificación y compilación

```sh
npm run typecheck
npm test
npx firebase-tools emulators:exec --only firestore --project demo-gimmechocolate "npm run test:rules"
npm run export:native
```

Para generar un APK de distribución interna dentro de la cuota de Expo, ejecuta `npx eas-cli build --platform android --profile preview` con una cuenta Expo. Para probar iOS con Xcode, usa el perfil `ios-simulator` o un dispositivo propio configurado para desarrollo. TestFlight y la App Store requieren la membresía de Apple Developer. Un APK que se compila sin la configuración de Firebase abre la demo local.

El diseño de producto está en [DESIGN.md](DESIGN.md). Los recursos de ImageGen y sus prompts están en [assets/ORIGEN.md](assets/ORIGEN.md).
# GimmeChocolate
