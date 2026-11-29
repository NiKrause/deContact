<script>
    /**
     * @component The section of a new photo: the picked or taken image in a dialog, under a
     * round section. Dragging (mouse or finger) moves the image under it; two fingers, the
     * mouse wheel or the slider zoom; with the keyboard the arrow keys move it (Shift: further)
     * and + and − zoom. "Use photo" makes the card's photo of what the section shows
     * (photo.js photoOfSquare); Cancel, Escape and the close button keep the photo as it was.
     *
     * Dragging, pinching and the mouse wheel are svelte-easy-crop's. The slider, the keys and
     * the section in pixels are ours (photo.js clampOffset, sectionOf), from the numbers it
     * binds (`crop`, `zoom`) and the size of its image on the screen. Its own area is a
     * `role="button"` without a name, so it is hidden from assistive technology; the region
     * around it is what the keyboard reaches, named and described.
     */
    import { onMount } from "svelte";
    import Cropper from "svelte-easy-crop";
    import { Button, ComposedModal, InlineLoading, ModalBody, ModalFooter, ModalHeader, Slider } from "carbon-components-svelte";
    import { MAX_ZOOM, clampOffset, imageToCrop, photoOfSquare, sectionOf } from "#lib/photo/photo.js";
    import { _ } from "#lib/i18n/index.js";

    /**
     * @type {{
     *   file: Blob,
     *   onapply: (photo: string) => void,
     *   oncancel: () => void,
     *   onproblem: (error: unknown) => void
     * }}
     */
    let { file, onapply, oncancel, onproblem } = $props();
    const uid = $props.id();

    /** @type {{ canvas: HTMLCanvasElement, url: string, width: number, height: number } | undefined} */
    let image = $state();
    /** where the image's centre is, from the middle, in pixels of the screen (svelte-easy-crop's `crop`) */
    let offset = $state({ x: 0, y: 0 });
    let zoom = $state(1);
    /** the image's size on the screen at zoom 1, as svelte-easy-crop measures it */
    let shown = $state();
    let busy = $state(false);
    /** @type {HTMLDivElement | undefined} */
    let stage = $state();

    onMount(async () => {
        try {
            image = await imageToCrop(file);
        } catch (error) {
            onproblem(error);
        }
    });

    function measure() {
        const img = stage?.querySelector("img");
        if (img?.complete && img.width > 0 && img.height > 0) shown = { width: img.width, height: img.height };
    }

    /**
     * The dialog has come to rest: svelte-easy-crop measures where its area is only when the
     * image loads and on a resize, and during the dialog's entrance it is still moving. The
     * place matters for zooming at the fingers or the mouse.
     */
    function settled(event) {
        if (event.detail?.open) window.dispatchEvent(new Event("resize"));
    }

    function zoomTo(value) {
        zoom = Math.min(MAX_ZOOM, Math.max(1, Math.round(value * 100) / 100));
        if (shown) offset = clampOffset(offset, shown, zoom);
    }

    const ZOOM_STEP = 0.1;
    function onkeydown(event) {
        if (!shown || event.altKey || event.ctrlKey || event.metaKey) return;
        const step = event.shiftKey ? 50 : 10;
        const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
        if (moves[event.key]) {
            const [x, y] = moves[event.key];
            offset = clampOffset({ x: offset.x + x, y: offset.y + y }, shown, zoom);
        } else if (event.key === "+" || event.key === "=") {
            zoomTo(zoom + ZOOM_STEP);
        } else if (event.key === "-") {
            zoomTo(zoom - ZOOM_STEP);
        } else {
            return;
        }
        event.preventDefault();
    }

    async function use() {
        if (!image || !shown || busy) return;
        busy = true;
        try {
            const section = sectionOf({ offset, zoom, shown, natural: image });
            onapply(await photoOfSquare(image.canvas, section));
        } catch (error) {
            onproblem(error);
        } finally {
            busy = false;
        }
    }
</script>

<svelte:window onresize={measure} />

<ComposedModal
    open
    class="photo-crop"
    preventCloseOnClickOutside
    data-testid="photo-crop"
    on:close={oncancel}
    on:transitionend={settled}>
    <ModalHeader title={$_("photoCrop.title")} iconDescription={$_("common.close")} />
    <ModalBody hasForm>
        <p class="hint" id="{uid}-hint">{$_("photoCrop.hint")}</p>
        <!-- the place the arrow keys and + and − act on: an application region, so that a screen
             reader passes the keys on; what svelte-easy-crop draws inside is hidden from it -->
        <!-- svelte-ignore a11y_no_noninteractive_tabindex a11y_no_noninteractive_element_interactions -->
        <div
            class="stage"
            bind:this={stage}
            role="application"
            tabindex="0"
            aria-label={$_("photoCrop.section")}
            aria-describedby="{uid}-hint"
            data-modal-primary-focus
            data-testid="photo-crop-stage"
            onloadcapture={measure}
            {onkeydown}>
            {#if image}
                <div class="cropper" aria-hidden="true">
                    <Cropper image={image.url} bind:crop={offset} bind:zoom minZoom={1} maxZoom={MAX_ZOOM} aspect={1} cropShape="round" showGrid={false} />
                </div>
            {:else}
                <InlineLoading description={$_("photoCrop.opening")} />
            {/if}
        </div>
        <Slider
            labelText={$_("photoCrop.zoom")}
            min={1}
            max={MAX_ZOOM}
            step={ZOOM_STEP}
            value={zoom}
            minLabel="1×"
            maxLabel="{MAX_ZOOM}×"
            hideTextInput
            fullWidth
            disabled={!shown}
            on:input={(event) => zoomTo(event.detail)} />
    </ModalBody>
    <ModalFooter>
        <Button kind="secondary" on:click={oncancel}>{$_("common.cancel")}</Button>
        <Button kind="primary" disabled={!shown || busy} on:click={use} data-testid="photo-crop-use">
            {busy ? $_("photoCrop.using") : $_("photoCrop.use")}
        </Button>
    </ModalFooter>
</ComposedModal>

<style>
    .hint {
        margin-bottom: 1rem;
    }
    /* as wide as the dialog, and as high as the screen leaves room for, beside the header, the
       hint, the slider and the buttons: nothing in the dialog scrolls */
    .stage {
        position: relative;
        width: 100%;
        height: clamp(12rem, 100vh - 28rem, 22rem);
        margin-bottom: 1.5rem;
        overflow: hidden;
        background: #161616;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .stage:focus-visible {
        outline: 2px solid var(--cds-focus, #0f62fe);
        outline-offset: 2px;
    }
    .cropper {
        position: absolute;
        inset: 0;
    }
    .stage :global(.bx--inline-loading__text) {
        color: #f4f4f4;
    }
</style>
