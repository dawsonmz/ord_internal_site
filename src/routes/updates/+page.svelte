<script lang="ts">
  import { Dot, Link } from '@lucide/svelte/icons';
  import { PortableText } from '@portabletext/svelte';
  import { Crumb, CrumbHome, CrumbPage, CrumbSeparator } from '$lib/components/breadcrumb/index';
  import PortablePostImage from '$lib/components/portable_text/portable_post_image.svelte';
  import { formatDateTextWithWeekdayAndYear } from '$lib/util/datetime';

  let { data } = $props();

  const components = { types: { image: PortablePostImage } };
</script>

<svelte:head>
  <title>Updates · Oslo Roller Derby</title>
</svelte:head>

<Crumb>
  <CrumbHome />
  <CrumbSeparator />
  <CrumbPage>Updates</CrumbPage>
</Crumb>

<h1 class="sr-only">Updates</h1>
<div class="flex flex-col gap-8">
  {#each data.posts as post}
    <article class="flex flex-col gap-1 bottom-faded-border pb-8!">
      <h2 id={post.slug} class="text-2xl sm:text-3xl font-semibold">
        {post.title}
      </h2>
      <div class="flex gap-1 items-center">
        <div class="text-lg sm:text-xl subheading">
          {formatDateTextWithWeekdayAndYear(post.date)}
        </div>
        <Dot />
        <a class="strong-hover" href="/updates#{post.slug}">
          <Link size={20}/>
        </a>
      </div>
      <div class="text-md italic">By {post.author}</div>
      <div class="rich-text mt-4">
        <PortableText value={post.post} {components} />
      </div>
    </article>
  {/each}
</div>
