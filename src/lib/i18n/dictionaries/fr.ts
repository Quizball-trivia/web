import { fr as gameTexts } from "@/features/demos/texts/fr";
import { fr as flairCopy } from "@/features/flair/copy/fr";
import messages from "@/messages/fr.json";
import type { MessageDictionary } from "../client-messages";

const dictionary: MessageDictionary = { ...messages, flairCopy, gameTexts };
export default dictionary;
