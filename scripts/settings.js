// ============================================================
// not-dice | settings.js
// Configuración de ajustes del módulo
// ============================================================

Hooks.once("init", () => {
    (globalThis.notDiceLogger || console).info("Registrando configuraciones...");

    game.settings.register("not-dice", "enableDebugLogs", {
        name: "Habilitar Logs de Depuración",
        hint: "Muestra logs detallados y trazas de depuración del módulo en la consola.",
        scope: "client",
        config: true,
        type: Boolean,
        default: false
    });

    // --- Configuraciones Generales (module.js) ---
    game.settings.register("not-dice", "enableSimultaneousRoll", {
        name: "Tirada de Ataque Simultánea",
        hint: "Realiza la tirada de ataque automáticamente al abrir el diálogo de daño.",
        scope: "client",
        config: true,
        type: Boolean,
        default: true,
        restricted: true
    });

    game.settings.register("not-dice", "enableAutoDamageRequestOnHit", {
        name: "Auto Solicitar Daño al Acertar",
        hint: "Si un jugador acierta un ataque, el GM envía automáticamente al jugador el botón para lanzar daño.",
        scope: "client",
        config: true,
        type: Boolean,
        default: false,
        restricted: true
    });

    game.settings.register("not-dice", "enableSound", {
        name: "Sonido de Dados",
        hint: "Reproducir sonido si Dice So Nice no está activo.",
        scope: "client",
        config: true,
        type: Boolean,
        default: true
    });

    game.settings.register("not-dice", "enableCustomDiceColors", {
        name: "Colores de Dados Personalizados",
        hint: "Si está activo, colorea los dados en 3D (Dice So Nice) según el tipo de daño.",
        scope: "client",
        config: true,
        type: Boolean,
        default: true
    });

    game.settings.register("not-dice", "enablePlayerColorChat", {
        name: "Fondo de Chat por Jugador",
        hint: "Colorea el fondo y los bordes de los mensajes del chat con el color asignado a cada jugador.",
        scope: "client",
        config: true,
        type: Boolean,
        default: true
    });

    game.settings.register("not-dice", "enableHealingTargetWarning", {
        name: "Advertencia de Objetivo No Amistoso en Curaciones",
        hint: "Si intentas curar a un objetivo hostil o neutral, muestra un diálogo previo para elegir si curar a ese objetivo o curarte a ti mismo.",
        scope: "client",
        config: true,
        type: Boolean,
        default: true
    });

    game.settings.register("not-dice", "enableMasteryChatMessages", {
        name: "Mostrar Mensajes de Maestría en el Chat",
        hint: "Publica una tarjeta informativa en el chat cuando se activa y aplica una maestría de arma sobre un objetivo.",
        scope: "client",
        config: true,
        type: Boolean,
        default: true
    });

    game.settings.register("not-dice", "enableSharedCellTargetPrompt", {
        name: "Confirmar Objetivo en Celda Compartida",
        hint: "Si atacas a un objetivo que comparte celda o se superpone con otro actor, muestra un diálogo para elegir a cuál atacar.",
        scope: "client",
        config: true,
        type: Boolean,
        default: true
    });

    game.settings.register("not-dice", "enableAdvantageSuggestions", {
        name: "Sugerencias de Ventaja y Desventaja",
        hint: "Detecta estados y condiciones del atacante y del objetivo para sugerir automáticamente ventaja o desventaja en los ataques.",
        scope: "client",
        config: true,
        type: Boolean,
        default: true
    });

    game.settings.register("not-dice", "enableAttackEffects", {
        name: "Efectos y Estados en Ataques",
        hint: "Lee los efectos y estados configurados en la actividad de ataque y propone aplicarlos al objetivo al acertar.",
        scope: "client",
        config: true,
        type: Boolean,
        default: true
    });

    game.settings.register("not-dice", "syncAnimaterOnDamage", {
        name: "Animater: Animar al Aplicar Daño",
        hint: "Si está activo y usas el módulo Animater, retrasa la animación de los ataques hasta que se aplique el daño en lugar de reproducirla al lanzar el ataque.",
        scope: "client",
        config: true,
        type: Boolean,
        default: true
    });

    game.settings.register("not-dice", "enableQuickAttackHover", {
        name: "Ataque Rápido al Apuntar (Hover)",
        hint: "Si está activo, al tener seleccionado un token propio y mantener el puntero 2 segundos sobre un token hostil, aparece un ícono clickeable para marcarlo como objetivo y elegir un arma equipada o favorito para atacar.",
        scope: "client",
        config: true,
        type: Boolean,
        default: false
    });

    game.settings.register("not-dice", "ignoreAttackDelayForGM", {
        name: "Ignorar delay para GM",
        hint: "Si está activo, el GM no tendrá tiempo de espera ni límite de cadencia para lanzar ataques consecutivos.",
        scope: "world",
        config: true,
        type: Boolean,
        default: true
    });

    // --- Configuraciones de Áreas y Traducción (saving-throw.js) ---
    game.settings.register("not-dice", "enableTemplateIntercept", {
        name: "Detectar Área de Efecto",
        hint: "Muestra un diálogo con los tokens afectados al colocar una plantilla.",
        scope: "client",
        config: true,
        type: Boolean,
        default: true,
        restricted: true
    });

    game.settings.register("not-dice", "enableTranslation", {
        name: "Habilitar Traducción de Descripciones",
        hint: "Traduce automáticamente la descripción de los hechizos al español usando MyMemory.",
        scope: "client",
        config: true,
        type: Boolean,
        default: true,
        restricted: true
    });

    game.settings.register("not-dice", "myMemoryEmail", {
        name: "Email para MyMemory (Opcional)",
        hint: "Ingresa tu email para aumentar el límite de uso diario de la API gratuita de MyMemory.",
        scope: "client",
        config: true,
        type: String,
        default: "",
        restricted: true
    });
});
