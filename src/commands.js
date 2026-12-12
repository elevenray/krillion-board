import { SlashCommandBuilder } from 'discord.js';

export const commands = [
  new SlashCommandBuilder()
    .setName('log')
    .setDescription("Log your Krillion result for the day")
    .addNumberOption((o) =>
      o
        .setName('depth')
        .setDescription('Your depth / score from Krillion (higher = deeper)')
        .setRequired(true)
        .setMinValue(0)
        .setMaxValue(1000000),
    )
    .addStringOption((o) =>
      o
        .setName('rarest')
        .setDescription('Your rarest answer today (shown as a spoiler)')
        .setMaxLength(100),
    )
    .addStringOption((o) =>
      o
        .setName('date')
        .setDescription('Backfill a past day, format YYYY-MM-DD (defaults to today)')
        .setMaxLength(10),
    ),

  new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription("Show your group's Krillion standings")
    .addStringOption((o) =>
      o
        .setName('period')
        .setDescription('Which standings to show (default: this week)')
        .addChoices(
          { name: 'Today', value: 'today' },
          { name: 'This week', value: 'week' },
          { name: 'All time', value: 'all' },
        ),
    ),

  new SlashCommandBuilder()
    .setName('streak')
    .setDescription('Show current and best play streaks')
    .addUserOption((o) => o.setName('user').setDescription('Defaults to you')),

  new SlashCommandBuilder()
    .setName('undo')
    .setDescription("Remove your logged result for today (or a given day)")
    .addStringOption((o) =>
      o.setName('date').setDescription('YYYY-MM-DD (defaults to today)').setMaxLength(10),
    ),
].map((c) => c.toJSON());
