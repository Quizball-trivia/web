import { es as gameTexts } from "@/features/demos/texts/es";
import { es as flairCopy } from "@/features/flair/copy/es";
import messages from "@/messages/es.json";
import type { MessageDictionary } from "../client-messages";

const dictionary: MessageDictionary = { ...messages, flairCopy, gameTexts };
export default dictionary;
