// Every language at once: server code only. The browser loads one of them (client-messages.ts).
import ar from "./ar";
import de from "./de";
import el from "./el";
import es from "./es";
import fr from "./fr";
import id from "./id";
import it from "./it";
import ka from "./ka";
import pt from "./pt";
import ru from "./ru";
import tr from "./tr";
import en from "@/messages/en.json";
import type { MessageDictionary } from "../client-messages";
import type { Locale } from "../locale-config";

export const dictionaries: Readonly<Record<Locale, MessageDictionary>> = { en, ka, es, tr, ru, pt, de, fr, el, it, id, ar };
