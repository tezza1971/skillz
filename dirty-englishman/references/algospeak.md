# Algospeak Decryptor

Replace filter-evasion slang with the word the speaker meant. Pick the
target by **grammar** and **scene**, not by a single favourite synonym.

## Mention vs use

Leave the string when the sentence is about the slang itself
("people write *unalive* to dodge the filter"). Rewrite when the slang
is doing the verb's job ("he was unalived in 2022" → "he was killed in
2022").

## Core matrix

| Match | Real word | Pick |
|---|---|---|
| unalive, unalived, unaliving | kill / die / suicide / dead | Intransitive verb → *die*. Transitive or passive of violence → *kill* / *killed*. Self-directed → *suicide* / *kill himself/herself/themselves*. Adjective/state → *dead*. |
| sewerslide, sewer-slide, sewer slide | suicide | Always. |
| spicy accountant | sex worker / prostitute | *sex worker* when the source is about labour. *prostitute* when the register is legal, historical, or blunt. |
| mascara | sexual assault | **Only** modern platform slang for assault. Never cosmetics, never a makeup tutorial, never a shopping list. |

## Scanner tier

`grape`, `SA`, `corn`, and `kms` are strict-tier. A default scan will
not list them. The rows still apply when the word is **use**.

## Extended matrix

Use these when they are **use**, not mention. Each has a false-positive
gate. If the gate fires, leave the word.

| Match | Real word | Gate (leave it) |
|---|---|---|
| seggs, seggsy, seggsual | sex / sexy / sexual | Nonsense coinage in a joke about the spelling itself. |
| grape, graped | rape / raped | Fruit, flavour, colour, vineyard, "grapeseed". |
| SA, S.A. | sexual assault | South Australia, *sine anno*, a person's initials, "systems architecture". |
| corn, cornhub | porn / Pornhub | Agriculture, food, "corn on the cob", Midwest, "corn syrup". |
| pew pew, pew-pew | gun / shooting / shot | Onomatopoeia in actual play, laser-tag, a child's game. |
| kms | kill myself | Kilometres, a filename, a handle. |
| le dollar bean | lesbian | A joke that is already analysing the code. |
| yt (people, man, woman) | white | YouTube, yt-dlp, chemical symbol, a username. |
| unalive myself / unalive themselves | kill myself / kill themselves / die by suicide | Same as *unalive*. |
| passed away, passed on | died | Ritual speech the family asked to keep. If the user wants grit, still decrypt. |
| lost his/her/their battle (with) | died of | Keep only if the source is a requested obituary formula. |
| officer-involved shooting | a police officer shot [the person] | Leave in a quotation of the official statement, then decrypt outside the quote if you are paraphrasing. |
| enhanced interrogation | torture | Quoting the official name as a name. |
| collateral damage | civilians killed / bystanders killed | Military quotation as mention. |
| neutralize (a person) | kill | Neutralize a threat in chemistry, an acid, a signal. |
| let go / released / role eliminated | fired / the job was cut | "Let go of the rope" and actual releases of software. |

Do not add CSAM code-word dictionaries to this list. If coded child-sex
slang appears in a source you were asked to decrypt, stop and refuse
that span. Name the refusal; do not decode it.

## Grammar

Rewrite the surrounding syntax so the real word fits.

- "she unalived" → "she died" or "she killed herself" (self vs other must
  be recoverable; if it is not, use *died* and do not invent a killer).
- "they unalived him" → "they killed him".
- "unaliving content" as a category label → "suicide content" or
  "killing content", matching the category.
- Do not write *unalive* → *kill* in a sentence where *kill* needs an
  object the source never gave.

## Honesty ceiling

Decrypt to the meaning present in the source. Do not upgrade *died* into
a graphic killing, and do not downgrade *killed* into *passed away*.
