<script lang="ts">
  import { PortableText } from '@portabletext/svelte';
  import PortableModuleImage from '$lib/components/portable_text/portable_module_image.svelte';

  let { text } = $props();

  const components = { types: { image: PortableModuleImage } };
</script>

<div class="rich-text">
  <PortableText value={text} {components} />
</div>
