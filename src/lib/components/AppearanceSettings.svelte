<script>
    /**
     * @component Settings → Appearance (#110): light or dark, and the accent colour. Each
     * applies at once and is kept in this browser. The language is in the header
     * (HeaderLanguage.svelte), on every screen.
     */
    import ThemeSwitch from "./ThemeSwitch.svelte";
    import AccentSwitch from "./AccentSwitch.svelte";
</script>

<div class="appearance">
    <!-- light or dark, else as the system is set -->
    <ThemeSwitch />
    <!-- the colour of buttons, links and marks -->
    <AccentSwitch />
</div>

<style>
    .appearance {
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
    }
</style>
