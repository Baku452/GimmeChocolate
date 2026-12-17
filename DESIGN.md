# Documento de diseño de la app de reunión navideña

**Estado del diseño.** Borrador para validar el alcance del MVP.

La pantalla principal es una sala de Navidad en pixel art de estilo Padoru. A medida que los invitados se unen, sus avatares aparecen en la sala y muestran en un globo de texto qué llevará o aportará cada persona.

## Requisitos confirmados

- La app será nativa. La propuesta cubre Android e iOS con una sola base de código.
- La pantalla principal será una sala navideña con arte pixel art de estilo Padoru.
- Cada persona que se una a la sala aparecerá como un avatar con un globo para su aporte.
- La infraestructura se mantendrá en **US$0 al mes** y los servicios se configurarán en planes gratuitos.
- Sentry queda pospuesto. Durante el MVP, el diagnóstico se hará con las herramientas de desarrollo de Expo y Firebase.

## Alcance propuesto del MVP

El diseño parte de una reunión privada, una persona organizadora y una lista de invitados conocida de antemano. La confirmación de asistencia se mantiene como propuesta independiente de la incorporación a la sala.

| Pantalla | Quién la usa | Qué permite hacer |
| --- | --- | --- |
| Acceso | Invitados y organizador | Crear cuenta o iniciar sesión, verificar el correo y recuperar la contraseña. |
| Sala de Navidad | Invitados y organizador | Ver quién se unió y qué aportará cada persona. El invitado puede tocar su avatar para registrar o editar su aporte. |
| Mi consumo | Invitado | Registrar y actualizar cuántos pedazos de panetón y tazas de chocolate espera consumir en la reunión. |
| Detalles de la reunión | Invitados y organizador | Consultar fecha, hora y lugar. El invitado puede confirmar o rechazar la invitación si se incluye esa función en el MVP. |
| Organización | Organizador | Actualizar los datos de la reunión, gestionar la lista de invitados y ver en tiempo real cuánto panetón y chocolate se necesita. |

Si se habilita la confirmación, el estado inicial es «Pendiente» y el invitado puede cambiar su respuesta después. Un cambio a «No asistiré» borra el aporte en la misma operación. El organizador es quien puede consultar los correos y las respuestas de asistencia.

## Sala de Navidad

La sala se representa como una escena de pixel art en vista frontal, con un árbol iluminado, regalos y espacio para los personajes. Los avatares tienen siluetas chibi y accesorios navideños de estilo Padoru. Para el MVP se propone un catálogo de sprites y un fondo incluidos en la app. Los globos usan texto de alto contraste y se leen con el tamaño de letra configurado en el dispositivo.

- **Entrada.** Se propone que «unirse» sea entrar por primera vez a la sala con una invitación válida. El avatar aparece para quienes estén viendo la sala y sigue visible cuando la persona cierra la app. Volver a entrar conserva el mismo avatar y su posición relativa.
- **Aportes.** Cada avatar muestra el nombre visible y un globo con el aporte vigente, por ejemplo, «Llevo panetón». Mientras el aporte esté vacío, el globo muestra «Aporte por definir». Tocar el propio avatar abre el formulario y aclara que el texto será visible para los invitados de la reunión.
- **Espacio en pantalla.** Los avatares se ordenan por fecha de incorporación y ocupan posiciones separadas. En pantallas pequeñas, la sala se recorre horizontalmente. Los globos largos muestran un resumen que se puede ampliar al tocarlos. El nombre y el aporte también están disponibles para el lector de pantalla.
- **Actualización.** Una nueva incorporación o un cambio de aporte aparece en los demás dispositivos sin recargar. Si se pierde la conexión, la sala indica que está reconectando y recupera el estado al volver. Una invitación revocada retira también el avatar de la sala.

## Registro previo de consumo

Se propone un formulario opcional, accesible desde la sala, con dos campos numéricos. Las cantidades se pueden actualizar antes de la reunión y se muestran de forma privada al invitado y al organizador. Los globos de la sala siguen mostrando lo que cada persona llevará.

| Campo | Unidad | Regla |
| --- | --- | --- |
| ¿Cuántos pedazos de panetón esperas comer? | Pedazos | Número entero de 0 a 99. |
| ¿Cuántas tazas de chocolate esperas tomar? | Tazas | Número entero de 0 a 99. |

La persona puede omitir el formulario y completarlo más adelante. Al enviar, registra ambas cantidades. El `0` indica que eligió no consumir ese producto. Una ficha sin formulario guardado figura como pendiente.

## Cálculo en tiempo real

El panel de organización suma las cantidades guardadas de los invitados activos y muestra el número de respuestas registradas y pendientes. Si se incluye la confirmación de asistencia, quedan fuera del cálculo los invitados que marcaron «No asistiré». Los totales se actualizan al guardar o editar una respuesta, al revocar una invitación y al cambiar su elegibilidad. Mientras queden respuestas pendientes, el panel muestra los totales como parciales.

- **Panetón.** El panel muestra el total de pedazos. Si el organizador configura cuántos pedazos rinde un panetón, divide el total por ese rendimiento y redondea hacia arriba. Con 28 pedazos y un rendimiento de 8 por panetón, se necesitan 4 panetones.
- **Chocolate.** El panel muestra el total de tazas. Si el organizador configura el volumen de una taza, multiplica las tazas por los mililitros y convierte el total a litros. Con 18 tazas de 200 ml, se necesitan 3,6 litros.

La conversión es opcional y usa valores positivos definidos por el organizador. El cálculo representa el consumo previsto total. Los aportes escritos en los globos sirven para coordinar quién lleva qué y se consultan por separado.

## Presupuesto de compra

El organizador puede definir el rendimiento del panetón y una receta por taza. La app calcula los mililitros de leche y los gramos de chocolate para taza, convierte cada cantidad a envases enteros y multiplica por el precio por envase. El precio y la fecha de consulta se guardan con la receta. Los importes se calculan en céntimos de sol.

La demo usa como referencias el panetón Tottus de 900 g a S/ 11,90, la leche Gloria de 946 ml a S/ 5,90 y la tableta Sol del Cusco de 90 g a S/ 6,30, consultados el 6 de diciembre de 2026. El organizador puede ajustar las cantidades de la receta y registrar precios de su tienda. [Panetón](https://www.tottus.com.pe/tottus-pe/lista/CATG56141/Navidad-Supermercado) · [Leche](https://www.tottus.com.pe/tottus-pe/articulo/144942887/leche-uht-entera-gloria-caja-946-ml/144942888) · [Chocolate](https://www.tottus.com.pe/tottus-pe/articulo/117116432/chocolate-para-taza-soldelcusco-90-g)

## Invitación y acceso

1. El organizador agrega a cada persona por correo y comparte manualmente por WhatsApp las instrucciones de instalación y acceso.
2. La persona inicia sesión con el correo invitado y una contraseña. Al crear la cuenta, la app solicita a Firebase el envío de un correo de verificación. Al volver a la app, la sesión se refresca para reconocer la verificación.
3. Firestore comprueba que el correo esté verificado y siga autorizado para la reunión. En el primer ingreso a la sala se registra el avatar. Si la persona usó otro correo, la app le indica que debe entrar con el de la invitación.
4. Desde la sala, la persona puede registrar su aporte y, por separado, su consumo previsto. La app muestra «Guardando» hasta recibir confirmación del servidor y conserva el borrador si hay un error o se pierde la conexión.

El correo verificado permite usar la misma cuenta en otro dispositivo y recuperar la contraseña con los mensajes integrados de Firebase. Spark aplica cuotas separadas para verificación y recuperación. [Límites de Firebase Authentication](https://firebase.google.com/docs/auth/limits)

## Arquitectura propuesta

| Capa | Elección | Responsabilidad |
| --- | --- | --- |
| App móvil | React Native, Expo, TypeScript y Expo Router | Pantallas, navegación, validación de formularios y estados de carga. |
| Identidad | Firebase Authentication en Spark | Sesión, verificación de correo y recuperación de contraseña. |
| Datos y permisos | Cloud Firestore Standard en Spark | Datos de la reunión, respuestas privadas y suscripciones en tiempo real para la sala y el panel de organización. |
| Compilación | EAS Build Free | Builds de prueba e instalación dentro de la cuota del plan. |

El SDK de Firebase conecta la app directamente con Auth y Firestore. La dirección se guarda como texto y los aportes son notas cortas. La configuración inicial crea la reunión y vincula el identificador de la cuenta organizadora desde la consola de Firebase. [Firebase en Expo](https://docs.expo.dev/guides/using-firebase/) · [Plan Spark](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) · [EAS Build Free](https://docs.expo.dev/billing/plans/)

La sala se suscribe a los avatares y el panel de organización se suscribe a las fichas privadas. Cada pantalla mantiene su suscripción mientras esté en primer plano. El panel calcula las sumas en el dispositivo a partir del último conjunto de fichas recibido, sin infraestructura adicional. Si pierde la conexión, conserva el último total recibido y lo marca como desactualizado hasta recuperar la conexión. Los sprites y el fondo se cargan del paquete de la app. Conviene probar el consumo de lecturas con el tamaño esperado del grupo. [Actualizaciones en tiempo real](https://firebase.google.com/docs/firestore/query-data/listen) · [Lecturas de una suscripción](https://firebase.google.com/docs/firestore/pricing#listening_to_query_results)

## Datos y permisos

| Documento | Campos principales | Acceso |
| --- | --- | --- |
| `events/{eventId}` | Título, fecha y hora, zona horaria, lugar, indicaciones, UID del organizador, pedazos por panetón y mililitros por taza opcionales. | Lectura para invitados autorizados. Edición de detalles y parámetros de cálculo por el organizador. |
| `events/{eventId}/guests/{emailKey}` | Nombre visible, estado de acceso, confirmación, aporte, ID de avatar, fecha de incorporación y estimación de consumo opcional. | El organizador gestiona la lista. Cada invitado activo accede a su ficha para registrar su incorporación, aporte, consumo y, si corresponde, respuesta de asistencia. |
| `events/{eventId}/roomMembers/{avatarId}` | Nombre visible, sprite, aporte y fecha de incorporación. El identificador de avatar es independiente del correo. | Visible para invitados activos y el organizador. Cada invitado solo puede crear o actualizar su propia entrada según las reglas de la sala. |

- Para el MVP, la app abre un identificador de reunión configurado de antemano. Cada invitado lee su ficha por identificador directo. La clave se deriva del correo verificado en minúsculas escapando `%` y `/` de forma reversible. La app y las reglas aplican la misma transformación.
- Las reglas deniegan el acceso por defecto. La lectura del evento y la sala exige una invitación activa o el rol de organizador. Los documentos compartidos admiten únicamente los campos de la tabla. La ficha privada conserva la respuesta de asistencia, el consumo estimado y las referencias de acceso. Las reglas de Firestore exigen que el consumo incluya ambos valores como números enteros no negativos y permiten al invitado modificar únicamente el de su propia ficha.
- Al crear la invitación, el organizador asigna un identificador de avatar aleatorio y estable. El primer ingreso, los cambios de aporte y la revocación actualizan la ficha privada y la entrada de sala en una sola operación atómica. Las reglas validan la correspondencia entre ambos documentos y protegen el nombre visible, el identificador de avatar, la fecha inicial de incorporación ya registrada y el UID del organizador. Revocar una invitación retira el avatar y conserva la respuesta en la ficha privada.
- El resumen del organizador se calcula a partir de las fichas activas. Cada ficha corresponde a un único avatar, incluso si el invitado reabre la app o entra desde otro dispositivo.

[Identidad en las reglas](https://firebase.google.com/docs/rules/rules-and-auth) · [Control por campo](https://firebase.google.com/docs/firestore/security/rules-fields) · [Operaciones atómicas](https://firebase.google.com/docs/firestore/manage-data/transactions)

## Presupuesto y distribución

Firebase permanece en **Spark, sin cuenta de facturación**. Firestore incluye una base gratuita con 50 000 lecturas y 20 000 escrituras diarias. Si se agota una cuota, la app muestra un error recuperable y el proyecto permanece en el plan gratuito. [Cuotas de Firestore](https://firebase.google.com/docs/firestore/quotas) · [Facturación de Firebase](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)

| Plataforma | Pruebas o distribución con US$0 | Publicación o distribución oficial |
| --- | --- | --- |
| Android | APK firmado distribuido directamente al grupo, sujeto a los requisitos de instalación del dispositivo. | Google Play cobra US$25 por el registro de desarrollador. |
| iOS | Simulador y pruebas temporales en dispositivos propios con Xcode. | Distribuir a invitados mediante TestFlight o App Store requiere Apple Developer Program, de US$99 al año a tarifa estándar. |

Con un presupuesto total de US$0, el piloto para invitados se planifica en Android. La participación de invitados con iPhone requiere resolver la distribución antes de comprometer una fecha de lanzamiento en esa plataforma. [APK con Expo](https://docs.expo.dev/build/internal-distribution/) · [Google Play Console](https://support.google.com/googleplay/android-developer/answer/6112435) · [Pruebas con Xcode](https://developer.apple.com/help/account/basics/about-your-developer-account/) · [Membresía de Apple](https://developer.apple.com/programs/whats-included/)

## Validación del MVP

1. Con la sala abierta en un dispositivo, un segundo invitado se une desde otro. Su avatar aparece en ambos. Al editar su aporte, los dos dispositivos muestran el globo actualizado sin recargar.
2. Al volver a la sala desde otro dispositivo se conserva un solo avatar por invitación. Revocar el acceso retira ese avatar y actualiza el resumen del organizador.
3. El emulador de Firebase verifica que una cuenta sin invitación, una sesión sin correo verificado y un invitado revocado carezcan de acceso. Las pruebas cubren los intentos de listar fichas privadas, editar avatares ajenos, cambiar permisos y escribir solo uno de los documentos que deben actualizarse juntos.
4. En un Android físico y en el simulador de iOS se prueba el flujo desde el acceso hasta el guardado de un aporte. La prueba incluye reconexión, pantalla pequeña, globos largos y lectura del nombre y aporte mediante tecnologías de asistencia.
5. Dos invitados registran su consumo desde dispositivos distintos. El panel cambia sin recargar y cada edición reemplaza la estimación anterior. Las pruebas distinguen un `0` de un formulario pendiente y comprueban que revocar una invitación o rechazar la asistencia, si está habilitada, excluye su consumo. También verifican el redondeo de panetones, la conversión a litros y la privacidad de las cantidades individuales.

[Pruebas de Security Rules](https://firebase.google.com/docs/firestore/security/test-rules-emulator)

## Decisiones pendientes

- Validar qué datos del evento debe mostrar la app y si el MVP incluirá una confirmación de asistencia independiente del ingreso a la sala.
- Confirmar si el cálculo de consumo entra en el MVP y qué tamaños de panetón y de taza se usarán si el grupo necesita conversiones para las compras.
- Confirmar si el grupo puede usar correo verificado para el acceso y si necesita instalación en iPhone para el piloto.
- Acordar cuánto tiempo se conservarán los correos y las respuestas después de la reunión.
