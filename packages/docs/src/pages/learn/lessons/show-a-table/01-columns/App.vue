<script setup lang="ts">
import { records } from './data'
</script>

<template>
    <section class="section">
        <h1 class="title">Throwbacks</h1>

        <table>
            <thead>
                <tr>
                    <th>Title</th>
                    <th>Year</th>
                    <th>Rating</th>
                </tr>
            </thead>
            <tbody>
                <tr v-for="row in records" :key="row.id">
                    <td>{{ row.title }}</td>
                    <td>{{ row.year }}</td>
                    <td>{{ row.rating }}</td>
                </tr>
            </tbody>
        </table>
    </section>
</template>
