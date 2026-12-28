<script lang="ts">
  import { page } from '$app/state';
</script>

<div class="stack"><h1>{page.status === 404 ? 'There is no such page' : 'Something went wrong'}</h1><p><a href="#/">Go to the overview</a></p></div>
