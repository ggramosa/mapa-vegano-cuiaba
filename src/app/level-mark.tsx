import type { Level } from "@/lib/places";

/** Círculo cheio (100% vegano), meio cheio (vegetariano) ou vazio (tem opção). Mesmo símbolo na lista e no mapa. */
export const LevelMark = ({ level }: { level: Level }) => <span className={`mark ${level}`} aria-hidden="true" />;
