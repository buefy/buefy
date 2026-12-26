// Code of the VeeValidate page. It is text and not an example that runs, because
// the docs don't install VeeValidate.

export const install = 'npm install vee-validate'

export const usage = `
<template>
    <form @submit="onSubmit">
        <b-field
            label="Email"
            :type="{ 'is-danger': !!errors.email }"
            :message="errors.email">
            <b-input v-model="email" v-bind="emailAttrs" type="email" />
        </b-field>

        <b-field
            label="Country"
            :type="{ 'is-danger': !!errors.country }"
            :message="errors.country">
            <b-select v-model="country" v-bind="countryAttrs" placeholder="Select a country">
                <option value="ca">Canada</option>
                <option value="jp">Japan</option>
            </b-select>
        </b-field>

        <b-button type="is-primary" native-type="submit" label="Send" />
    </form>
</template>

<script setup lang="ts">
import { BButton, BField, BInput, BSelect } from 'buefy'
import { useForm } from 'vee-validate'

// A function returns true, or the message to show
const { defineField, errors, handleSubmit } = useForm({
    validationSchema: {
        email: (value?: string) => /^\\S+@\\S+$/.test(value ?? '') || 'Enter an email address',
        country: (value?: string) => !!value || 'Select a country',
    },
})

const [email, emailAttrs] = defineField('email')
const [country, countryAttrs] = defineField('country')

const onSubmit = handleSubmit((values) => {
    console.log(values)
})
</script>
`
