import {
    ButtonBuilder,
    ButtonStyle,
    ContainerBuilder,
    SectionBuilder,
    SeparatorBuilder,
    TextDisplayBuilder,
    MessageFlags,
} from "discord.js";
import { messageCommand, MessageCommandContext, MessageCommandFlagKeys } from "../lib/handler/messageCommand.js";

export default class test extends messageCommand {
    public name: string = "test";
    public description: string = "A test command to preview Components V2 layout.";
    public aliases?: string[] = [];
    public usage: string = "{prefix}{command}";
    public examples?: string[] = ["test"];
    public cooldown: number | string = "5s";
    public flags: MessageCommandFlagKeys[] = ["devOnly", "onlyGuild"];
    public allowedRoles?: string[] = [];

    public async execute({ message, client }: MessageCommandContext): Promise<void> {

        const getEmoji = (name: string) => client.getEmoji(name, false) || "";

        const container = new ContainerBuilder()

            // ── Quest ──────────────────────────────────────────────────────────
            .addSectionComponents(
                new SectionBuilder()
                    .addTextDisplayComponents(
                        new TextDisplayBuilder().setContent(`${getEmoji("quest")} **Quest**`)
                    )
                    .setButtonAccessory(
                        new ButtonBuilder()
                            .setCustomId("test_quest")
                            .setLabel("Quest")
                            .setStyle(ButtonStyle.Secondary)
                            .setEmoji(`${getEmoji("quest")}` || "🎯")
                    )
            )

            // ── Separator ──────────────────────────────────────────────────────
            .addSeparatorComponents(new SeparatorBuilder().setDivider(true))

            // ── Nitro ──────────────────────────────────────────────────────────
            .addSectionComponents(
                new SectionBuilder()
                    .addTextDisplayComponents(
                        new TextDisplayBuilder().setContent(`${getEmoji("nitro_level_stone")} **Nitro**`)
                    )
                    .setButtonAccessory(
                        new ButtonBuilder()
                            .setCustomId("test_nitro")
                            .setLabel("Nitro")
                            .setStyle(ButtonStyle.Secondary)
                            .setEmoji(`${getEmoji("nitro_level_stone")}` || "💎")
                    )
            )

            // ── Separator ──────────────────────────────────────────────────────
            .addSeparatorComponents(new SeparatorBuilder().setDivider(true))

            // ── Boost ──────────────────────────────────────────────────────────
            .addSectionComponents(
                new SectionBuilder()
                    .addTextDisplayComponents(
                        new TextDisplayBuilder().setContent(`${getEmoji("boost_level_1")} **Boost**`)
                    )
                    .setButtonAccessory(
                        new ButtonBuilder()
                            .setCustomId("test_boost")
                            .setLabel("Boost")
                            .setStyle(ButtonStyle.Secondary)
                            .setEmoji(`${getEmoji("boost_level_1")}` || "🚀")
                    )
            );

        await message.reply({
            components: [container],
            flags: MessageFlags.IsComponentsV2,
        });
    }
}
