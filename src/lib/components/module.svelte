<script lang="ts">
  import { Dot } from '@lucide/svelte/icons';
  import { Tabs } from '@skeletonlabs/skeleton-svelte';
  import ModuleRichText from '$lib/components/module_rich_text.svelte';
  import TabControl from '$lib/components/tab_control.svelte';

  let { module, tabStates, index } = $props();

  let isShort = $derived(tabStates[index] == 'Short');
  let isDetailed = $derived(tabStates[index] == 'Detailed');
  let isAdvanced = $derived(tabStates[index] == 'Advanced');
</script>

<div class="flex items-center gap-1 text-base">
  {#if module.start_time} 
    <div>{module.start_time}</div>
    <Dot />
  {/if}
  <div>{module.minutes} minutes</div>
</div>
<Tabs
    value={tabStates[index]}
    onValueChange={e => {
      tabStates[index] = e.value;
      tabStates = [...tabStates];
    }}
>
  <Tabs.List class="mb-4">
    <TabControl value='Short' isSelected={isShort} />
    {#if module.detailed_text}
      <TabControl value='Detailed' isSelected={isDetailed} />
    {/if}
    {#if module.advanced_text}
      <TabControl value='Advanced' isSelected={isAdvanced} />
    {/if}
    <Tabs.Indicator class="border-y w-24" />
  </Tabs.List>

  <Tabs.Content value='Short'>
    <ModuleRichText text={module.short_text} />
  </Tabs.Content>
  {#if module.detailed_text}
    <Tabs.Content value='Detailed'>
      <ModuleRichText text={module.detailed_text} />
    </Tabs.Content>
  {/if}
  {#if module.advanced_text}
    <Tabs.Content value='Advanced'>
      <ModuleRichText text={module.advanced_text} />
    </Tabs.Content>
  {/if}
</Tabs>
