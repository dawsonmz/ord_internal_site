<script lang="ts">
  import { ChevronRight } from '@lucide/svelte';
  import { REQUIRED_SKILL_STAGES } from '@ord/shared';
  import { Portal, Tooltip } from '@skeletonlabs/skeleton-svelte';
  import { Crumb, CrumbHome, CrumbPage, CrumbSeparator } from '$lib/components/breadcrumb/index';
  import RequiredSkillDialog from '$lib/components/required_skill_dialog.svelte';
  import type { ProgressState, RequiredSkill } from '$lib/server/required_skills';
  import type { User } from '$lib/server/users';
  import { dropUserIdPrefix } from '$lib/util/users';

  let { data, form } = $props();

  let skillDialog: RequiredSkillDialog;
  let target: { user: User, skill: RequiredSkill, progress: ProgressState } | undefined = $state.raw();

  const classByProgress: Record<ProgressState, string> = {
    'Not started': 'not-started',
    'In progress': 'in-progress',
    'Completed': 'completed',
  };
</script>

<svelte:head>
  <title>Required Skills · Oslo Roller Derby</title>
</svelte:head>

<Crumb>
  <CrumbHome />
  <CrumbSeparator />
  <CrumbPage>Required Skills</CrumbPage>
</Crumb>

<h1 class="text-2xl font-semibold">Required Skills Progress</h1>

{#each REQUIRED_SKILL_STAGES as stage}
  {@const skills = data.required_skills.get(stage)}
  {#if skills}
    <div class="flex flex-col gap-3">
      <h2 class="font-bold text-lg">
        {stage}
      </h2>
      <div class="columns-2 gap-4 max-w-2xl">
        {#each skills as skill, index}
          <div class="grid grid-cols-[20px_1fr] gap-2 items-start break-inside-avoid">
            <span class="text-right tabular-nums">{index + 1}.</span>
            <span>{skill.title}</span>
          </div>
        {/each}
      </div>
    </div>
  {/if}
{/each}

{#snippet skaterCard(user: User)}
  <div class="flex flex-col gap-3 border border-(--light-color) bg-white dark:bg-(--dark-color) rounded-md shadow-md p-3">
    <div>
      <a class="flex justify-between strong-hover" href="/required-skills/{dropUserIdPrefix(user.user_id)}">
        <div class="font-semibold">
          {user.name}
        </div>
        <ChevronRight />
      </a>
    </div>

    {#each REQUIRED_SKILL_STAGES as stage}
      {@const skills = data.required_skills.get(stage)}
      {#if skills}
        <div class="flex flex-col gap-2">
          <div class="muted-text text-xs uppercase">
            {stage}
          </div>
          <div class="flex flex-wrap gap-2">
            {#each skills as skill, index (skill.slug)}
              {@const progress = data.required_skill_progress.get(user.user_id)?.[skill.slug] ?? 'Not started'}
              <Tooltip openDelay={200} closeOnPointerDown={true}>
                <Tooltip.Trigger
                    class="progress-dot {classByProgress[progress]}"
                    onclick={() => {
                      target = { user, skill, progress };
                      skillDialog.open();
                    }}
                >
                  {index + 1}
                </Tooltip.Trigger>
                <Portal>
                  <Tooltip.Positioner>
                    <Tooltip.Content class="bg-(--dark-color) text-white text-sm rounded shadow-md px-2 py-1">
                      {skill.title}
                    </Tooltip.Content>
                  </Tooltip.Positioner>
                </Portal>
              </Tooltip>
            {/each}
          </div>
        </div>
      {/if}
    {/each}
  </div>
{/snippet}

<div class="flex flex-col gap-4">
  <h2 class="font-bold text-lg">Skaters</h2>
  {#each data.users as user (user.user_id)}
    {@render skaterCard(user)}
  {/each}
</div>

{#if data.graduated_users.length > 0}
  <div class="flex flex-col gap-4">
    <h2 class="font-bold text-lg">Graduated Skaters</h2>
    {#each data.graduated_users as user (user.user_id)}
      {@render skaterCard(user)}
    {/each}
  </div>
{/if}

<RequiredSkillDialog
    bind:this={skillDialog}
    user={target?.user}
    skill={target?.skill}
    progress={target?.progress}
    {form}
/>
