<template>
  <v-container :class="{ 'setup-page': isBrowser }">
    <v-stepper
      v-model="currentStep"
      :class="isBrowser ? 'setup-wizard' : 'options mt-3 mb-9'">
      <ol
        v-if="isBrowser"
        class="setup-steps"
        aria-live="polite">
        <li
          v-for="(labelKey, index) in steps"
          :key="labelKey"
          :class="{ reached: currentStep >= index }"
          :aria-current="currentStep === index ? 'step' : null">
          <v-icon
            v-if="currentStep > index"
            size="15"
            aria-hidden="true">
            mdi-check
          </v-icon>
          <span v-else>{{ index + 1 }}</span>
          {{ t(labelKey) }}
        </li>
      </ol>
      <v-stepper-header v-else>
        <v-stepper-step
          :complete="currentStep > 0"
          step="0" />
        <v-divider />
        <v-stepper-step
          :complete="currentStep > 1"
          step="1" />
        <v-divider />
        <v-stepper-step
          :complete="currentStep > 2"
          step="2" />
        <v-divider />
        <v-stepper-step
          step="3"
          :complete="currentStep > 3" />
        <v-divider />
        <v-stepper-step
          step="4"
          :complete="currentStep > 4" />
      </v-stepper-header>

      <v-stepper-items>
        <v-stepper-content step="0">
          <div
            class="headline"
            role="heading"
            aria-level="2">
            {{ t('LabelChooseadapter') }}
          </div>
          <v-form>
            <v-radio-group
              v-model="adapter"
              :hide-details="isBrowser"
              class="service-selector">
              <div
                v-for="a in adapters"
                :key="a.type"
                :class="{ 'service-active': a.type === adapter }">
                <v-radio
                  :value="a.type">
                  <template #label>
                    <div class="heading">
                      {{ a.label }}
                    </div>
                  </template>
                </v-radio>
                <div
                  v-if="!isBrowser && a.type === 'webdav'"
                  class="caption ps-8 mb-2">
                  {{ t('DescriptionAdapterwedavexamples') }}
                </div>
                <div
                  v-if="!isBrowser && a.type === 's3'"
                  class="caption ps-8 mb-2">
                  {{ t('DescriptionAdapters3examples') }}
                </div>
                <div
                  v-if="!isBrowser"
                  class="caption ps-8 mb-5">
                  {{ a.description }}
                </div>
              </div>
            </v-radio-group>
            <div
              v-if="isBrowser"
              class="service-description"
              aria-live="polite">
              {{ selectedService.description }}
              <div
                v-if="adapter === 'webdav' || adapter === 's3'"
                class="caption mt-1">
                {{ t(adapter === 'webdav' ? 'DescriptionAdapterwedavexamples' : 'DescriptionAdapters3examples') }}
              </div>
            </div>
          </v-form>
          <div class="form-buttons flex-row-reverse justify-start">
            <v-btn
              class="primary"
              @click="currentStep++">
              {{ t('LabelContinue') }}
            </v-btn>
            <v-btn
              :to="{ name: 'IMPORTEXPORT' }"
              :aria-label="t('LabelImportExport')"
              class="me-2">
              <v-icon aria-hidden="true">
                mdi-export
              </v-icon>
              <template v-if="isBrowser">
                {{ t('LabelImportExport') }}
              </template>
            </v-btn>
          </div>
        </v-stepper-content>

        <v-stepper-content
          step="1"
          :class="{ 'profile-fields': isBrowser }">
          <div
            class="headline"
            role="heading"
            aria-level="2">
            {{ isBrowser ? selectedService.label : t('LabelAccountlabel') }}
          </div>
          <v-form>
            <v-text-field
              v-model="label"
              append-icon="mdi-label"
              :class="{ 'mt-2 mb-4': !isBrowser }"
              :label="t('LabelAccountlabel')"
              :hint="t('DescriptionAccountlabel')"
              :persistent-hint="true"
              @keydown.enter.prevent="currentStep++" />
          </v-form>
          <div class="form-buttons">
            <v-btn @click="currentStep--">
              {{ t('LabelBack') }}
            </v-btn>
            <v-btn
              class="primary"
              @click="currentStep++">
              {{ t('LabelContinue') }}
            </v-btn>
          </div>
        </v-stepper-content>

        <v-stepper-content
          step="2"
          :class="{ 'profile-fields': isBrowser }">
          <template v-if="waitingForLogin">
            <v-form>
              <v-progress-linear
                indeterminate
                class="my-3" />
              <p>{{ t('DescriptionWaitingForLogin') }}</p>
            </v-form>
            <div class="form-buttons">
              <v-btn @click="cancelPopupLogin">
                {{ t('LabelLoginFlowStop') }}
              </v-btn>
            </div>
          </template>
          <template v-else-if="adapter === 'nextcloud-bookmarks'">
            <div
              class="headline"
              role="heading"
              aria-level="2">
              {{ t('LabelServersetup') }}
            </div>
            <v-form>
              <v-text-field
                v-model="server"
                :rules="[validateUrl]"
                :label="t('LabelNextcloudurl')"
                :loading="isServerTestRunning || isLoginFlowRunning"
                :error-messages="
                  serverisNotHttps || serverTestError || loginFlowError
                "
                @keydown.enter.prevent="testNextcloudServer">
                <template slot="append-outer">
                  <v-icon
                    v-if="serverTestSuccessful"
                    color="green"
                    role="img"
                    :aria-label="t('LabelServerconnectionsuccessful')">
                    mdi-check
                  </v-icon>
                </template>
              </v-text-field>
            </v-form>
            <div class="form-buttons">
              <v-btn @click="currentStep--">
                {{ t('LabelBack') }}
              </v-btn>
              <v-btn
                v-if="!serverTestSuccessful"
                class="primary"
                :loading="isServerTestRunning"
                @click="testNextcloudServer">
                {{ t('LabelConnect') }}
              </v-btn>
              <template v-if="serverTestSuccessful">
                <v-btn
                  v-if="!isLoginFlowRunning"
                  class="primary"
                  @click="onFlowStart">
                  {{ t('LabelLoginFlowStart') }}
                </v-btn>
                <v-btn
                  v-if="isLoginFlowRunning"
                  @click="onFlowStop">
                  {{ t('LabelLoginFlowStop') }}
                </v-btn>
              </template>
            </div>
          </template>

          <template v-else-if="adapter === 'linkwarden'">
            <div
              class="headline"
              role="heading"
              aria-level="2">
              {{ t('LabelServersetup') }}
            </div>
            <v-form>
              <v-text-field
                v-model="server"
                :rules="[validateUrl]"
                :label="t('LabelLinkwardenurl')"
                :loading="isServerTestRunning"
                :error-messages="serverTestError || serverisNotHttps" />
              <v-text-field
                v-model="username"
                :label="t('LabelUsername')" />
              <v-text-field
                v-model="password"
                :label="t('LabelAccesstoken')"
                :type="showPassword ? 'text' : 'password'">
                <template #append>
                  <v-icon
                    role="button"
                    tabindex="0"
                    :aria-label="
                      showPassword
                        ? t('LabelHidepassword')
                        : t('LabelShowpassword')
                    "
                    @click="showPassword = !showPassword"
                    @keydown.enter="showPassword = !showPassword"
                    @keydown.space.prevent="showPassword = !showPassword">
                    {{ showPassword ? 'mdi-eye' : 'mdi-eye-off' }}
                  </v-icon>
                </template>
              </v-text-field>
            </v-form>
            <div class="form-buttons">
              <v-btn @click="currentStep--">
                {{ t('LabelBack') }}
              </v-btn>
              <v-btn
                class="primary"
                :loading="isServerTestRunning"
                @click="testLinkwardenServer">
                {{ t('LabelContinue') }}
              </v-btn>
            </div>
          </template>

          <template v-else-if="adapter === 'karakeep'">
            <div
              class="headline"
              role="heading"
              aria-level="2">
              {{ t('LabelServersetup') }}
            </div>
            <v-form>
              <v-text-field
                v-model="server"
                :rules="[validateUrl]"
                :label="t('LabelKarakeepurl')"
                :loading="isServerTestRunning"
                :error-messages="serverTestError || serverisNotHttps" />
              <v-text-field
                v-model="password"
                :label="t('LabelApiKey')"
                :hint="t('DescriptionApiKeyKarakeep')"
                :persistent-hint="true"
                :type="showPassword ? 'text' : 'password'">
                <template #append>
                  <v-icon
                    role="button"
                    tabindex="0"
                    :aria-label="
                      showPassword
                        ? t('LabelHidepassword')
                        : t('LabelShowpassword')
                    "
                    @click="showPassword = !showPassword"
                    @keydown.enter="showPassword = !showPassword"
                    @keydown.space.prevent="showPassword = !showPassword">
                    {{ showPassword ? 'mdi-eye' : 'mdi-eye-off' }}
                  </v-icon>
                </template>
              </v-text-field>
            </v-form>
            <div class="form-buttons">
              <v-btn @click="currentStep--">
                {{ t('LabelBack') }}
              </v-btn>
              <v-btn
                class="primary"
                :loading="isServerTestRunning"
                @click="testKarakeepServer">
                {{ t('LabelContinue') }}
              </v-btn>
            </div>
          </template>

          <template v-else-if="adapter === 'webdav'">
            <div
              class="headline"
              role="heading"
              aria-level="2">
              {{ t('LabelServersetup') }}
            </div>
            <v-form>
              <v-select
                :items="Object.keys(predefinedWebdavUrls)"
                :label="t('LabelPredefinedwebdavurls')"
                :placeholder="t('DescriptionPredefinedwebdavurls')"
                persistent-placeholder
                @change="server = predefinedWebdavUrls[$event]" />
              <v-text-field
                v-model="server"
                :rules="[validateUrl]"
                :label="t('LabelWebdavurl')"
                :loading="isServerTestRunning"
                :error-messages="serverTestError || serverisNotHttps" />
              <v-text-field
                v-model="username"
                :label="t('LabelUsername')" />
              <v-text-field
                v-model="password"
                :label="t('LabelPassword')"
                :type="showPassword ? 'text' : 'password'">
                <template #append>
                  <v-icon
                    role="button"
                    tabindex="0"
                    :aria-label="
                      showPassword
                        ? t('LabelHidepassword')
                        : t('LabelShowpassword')
                    "
                    @click="showPassword = !showPassword"
                    @keydown.enter="showPassword = !showPassword"
                    @keydown.space.prevent="showPassword = !showPassword">
                    {{ showPassword ? 'mdi-eye' : 'mdi-eye-off' }}
                  </v-icon>
                </template>
              </v-text-field>
              <v-text-field
                v-model="passphrase"
                class="mt-2"
                :label="t('LabelPassphrase')"
                :hint="t('DescriptionPassphrase')"
                :persistent-hint="true"
                :type="showPassphrase ? 'text' : 'password'">
                <template #append>
                  <v-icon
                    role="button"
                    tabindex="0"
                    :aria-label="
                      showPassphrase
                        ? t('LabelHidepassword')
                        : t('LabelShowpassword')
                    "
                    @click="showPassphrase = !showPassphrase"
                    @keydown.enter="showPassphrase = !showPassphrase"
                    @keydown.space.prevent="showPassphrase = !showPassphrase">
                    {{ showPassphrase ? 'mdi-eye' : 'mdi-eye-off' }}
                  </v-icon>
                </template>
              </v-text-field>
              <OptionClientCert
                v-model="includeCredentials"
                class="mt-2" />
            </v-form>
            <div class="form-buttons">
              <v-btn @click="currentStep--">
                {{ t('LabelBack') }}
              </v-btn>
              <v-btn
                class="primary"
                :loading="isServerTestRunning"
                @click="testWebdavServer">
                {{ t('LabelContinue') }}
              </v-btn>
            </div>
          </template>

          <template v-else-if="adapter === 's3'">
            <div
              class="headline"
              role="heading"
              aria-level="2">
              {{ t('LabelServersetup') }}
            </div>
            <v-form>
              <v-text-field
                v-model="server"
                :rules="[validateUrl]"
                :label="t('LabelS3endpoint')"
                :hint="t('DescriptionS3endpoint')"
                :persistent-hint="true"
                :loading="isServerTestRunning"
                :error-messages="serverTestError || serverisNotHttps" />
              <v-text-field
                v-model="region"
                class="mt-2"
                :label="t('LabelS3region')"
                :hint="t('DescriptionS3region')"
                :persistent-hint="true" />
              <v-text-field
                v-model="bucket"
                class="mt-2"
                :rules="[validateBucket]"
                :label="t('LabelS3bucket')" />
              <v-switch
                v-model="pathStyle"
                :label="t('LabelS3pathstyle')"
                :hint="t('DescriptionS3pathstyle')"
                :persistent-hint="true"
                dense
                class="mt-0 pt-0 mb-4" />
              <v-text-field
                v-model="username"
                :label="t('LabelS3accesskey')" />
              <v-text-field
                v-model="password"
                :label="t('LabelS3secretkey')"
                :type="showPassword ? 'text' : 'password'">
                <template #append>
                  <v-icon
                    role="button"
                    tabindex="0"
                    :aria-label="
                      showPassword
                        ? t('LabelHidepassword')
                        : t('LabelShowpassword')
                    "
                    @click="showPassword = !showPassword"
                    @keydown.enter="showPassword = !showPassword"
                    @keydown.space.prevent="showPassword = !showPassword">
                    {{ showPassword ? 'mdi-eye' : 'mdi-eye-off' }}
                  </v-icon>
                </template>
              </v-text-field>
              <v-text-field
                v-model="passphrase"
                class="mt-2"
                :label="t('LabelPassphrase')"
                :hint="t('DescriptionPassphrase')"
                :persistent-hint="true"
                :type="showPassphrase ? 'text' : 'password'">
                <template #append>
                  <v-icon
                    role="button"
                    tabindex="0"
                    :aria-label="
                      showPassphrase
                        ? t('LabelHidepassword')
                        : t('LabelShowpassword')
                    "
                    @click="showPassphrase = !showPassphrase"
                    @keydown.enter="showPassphrase = !showPassphrase"
                    @keydown.space.prevent="showPassphrase = !showPassphrase">
                    {{ showPassphrase ? 'mdi-eye' : 'mdi-eye-off' }}
                  </v-icon>
                </template>
              </v-text-field>
            </v-form>
            <div class="form-buttons">
              <v-btn @click="currentStep--">
                {{ t('LabelBack') }}
              </v-btn>
              <v-btn
                class="primary"
                :loading="isServerTestRunning"
                @click="testS3Server">
                {{ t('LabelContinue') }}
              </v-btn>
            </div>
          </template>

          <template v-else-if="adapter === 'git'">
            <div
              class="headline"
              role="heading"
              aria-level="2">
              {{ t('LabelServersetup') }}
            </div>
            <v-form>
              <v-text-field
                v-model="server"
                :rules="[validateUrl]"
                :label="t('LabelGiturl')" />
              <v-text-field
                v-model="username"
                :label="t('LabelUsername')" />
              <v-text-field
                v-model="password"
                :label="t('LabelPassword')"
                :type="showPassword ? 'text' : 'password'">
                <template #append>
                  <v-icon
                    role="button"
                    tabindex="0"
                    :aria-label="
                      showPassword
                        ? t('LabelHidepassword')
                        : t('LabelShowpassword')
                    "
                    @click="showPassword = !showPassword"
                    @keydown.enter="showPassword = !showPassword"
                    @keydown.space.prevent="showPassword = !showPassword">
                    {{ showPassword ? 'mdi-eye' : 'mdi-eye-off' }}
                  </v-icon>
                </template>
              </v-text-field>
            </v-form>
            <div class="form-buttons">
              <v-btn @click="currentStep--">
                {{ t('LabelBack') }}
              </v-btn>
              <v-btn
                class="primary"
                @click="currentStep++">
                {{ t('LabelContinue') }}
              </v-btn>
            </div>
          </template>

          <template v-else-if="adapter === 'google-drive'">
            <div
              class="headline"
              role="heading"
              aria-level="2">
              {{ t('LabelGoogledrivesetup') }}
            </div>
            <v-form class="mt-2">
              <v-alert
                v-if="loginFlowError"
                dense
                color="error">
                {{ loginFlowError }}
              </v-alert>
              <v-btn
                color="primary"
                @click="loginGoogleDrive">
                {{ t('LabelLogingoogle') }}
              </v-btn>
              <p class="mt-2">
                {{ t('DescriptionLogingoogle') }}
              </p>
            </v-form>
            <div class="form-buttons">
              <v-btn @click="currentStep--">
                {{ t('LabelBack') }}
              </v-btn>
            </div>
          </template>

          <template v-else-if="adapter === 'dropbox'">
            <div
              class="headline"
              role="heading"
              aria-level="2">
              {{ t('LabelDropboxsetup') }}
            </div>
            <v-form class="mt-2">
              <v-alert
                v-if="loginFlowError"
                dense
                color="error">
                {{ loginFlowError }}
              </v-alert>
              <v-btn
                color="primary"
                @click="loginDropbox">
                {{ t('LabelLogindropbox') }}
              </v-btn>
              <p class="mt-2">
                {{ t('DescriptionLogindropbox') }}
              </p>
            </v-form>
            <div class="form-buttons">
              <v-btn @click="currentStep--">
                {{ t('LabelBack') }}
              </v-btn>
            </div>
          </template>
        </v-stepper-content>

        <v-stepper-content
          step="3"
          :class="{ 'profile-fields': isBrowser }">
          <div
            class="headline"
            role="heading"
            aria-level="2">
            {{ t('LabelSyncfoldersetup') }}
          </div>
          <v-form>
            <template v-if="adapter === 'nextcloud-bookmarks'">
              <div
                v-if="!isBrowser"
                class="text-h6"
                role="heading"
                aria-level="3">
                {{ t('LabelServerfolder') }}
              </div>
              <div class="caption">
                {{ t('DescriptionServerfolder') }}
              </div>
              <v-text-field
                v-model="serverRoot"
                :placeholder="'/'"
                :rules="[validateServerRoot]"
                :label="t('LabelServerfolder')" />
            </template>

            <template v-if="adapter === 'linkwarden'">
              <div
                v-if="!isBrowser"
                class="text-h6"
                role="heading"
                aria-level="3">
                {{ t('LabelServerfolder') }}
              </div>
              <div class="caption">
                {{ t('DescriptionServerfolderlinkwarden') }}
              </div>
              <v-text-field
                v-model="serverFolder"
                :label="t('LabelServerfolder')" />
            </template>

            <template v-if="adapter === 'karakeep'">
              <div
                v-if="!isBrowser"
                class="text-h6"
                role="heading"
                aria-level="3">
                {{ t('LabelServerfolder') }}
              </div>
              <div class="caption">
                {{ t('DescriptionServerfolderkarakeep') }}
              </div>
              <v-text-field
                v-model="serverFolder"
                :label="t('LabelServerfolder')" />
            </template>

            <template v-if="adapter === 'webdav'">
              <div
                v-if="!isBrowser"
                class="text-h6"
                role="heading"
                aria-level="3">
                {{ t('LabelBookmarksfile') }}
              </div>
              <v-text-field
                v-model="bookmark_file"
                class="mb-2"
                append-icon="mdi-file-document"
                :rules="[validateBookmarksFile]"
                :label="t('LabelBookmarksfile')"
                :hint="t('DescriptionBookmarksfile')"
                :persistent-hint="true" />
              <OptionFileType v-model="bookmark_file_type" />
            </template>

            <template v-if="adapter === 's3'">
              <div
                v-if="!isBrowser"
                class="text-h6"
                role="heading"
                aria-level="3">
                {{ t('LabelBookmarksfile') }}
              </div>
              <v-text-field
                v-model="bookmark_file"
                class="mb-2"
                append-icon="mdi-file-document"
                :rules="[validateBookmarksFile]"
                :label="t('LabelBookmarksfile')"
                :hint="t('DescriptionBookmarksfiles3')"
                :persistent-hint="true" />
              <OptionFileType v-model="bookmark_file_type" />
            </template>

            <template v-if="adapter === 'git'">
              <div
                v-if="!isBrowser"
                class="text-h6"
                role="heading"
                aria-level="3">
                {{ t('LabelBookmarksfile') }}
              </div>
              <v-text-field
                v-model="bookmark_file"
                class="mb-2"
                append-icon="mdi-file-document"
                :rules="[validateBookmarksFile]"
                :label="t('LabelBookmarksfile')"
                :hint="t('DescriptionBookmarksfilegit')"
                :persistent-hint="true" />
              <OptionFileType v-model="bookmark_file_type" />
              <v-text-field
                v-model="branch"
                class="mb-2"
                :label="t('LabelGitbranch')" />
            </template>

            <template v-if="adapter === 'google-drive'">
              <div
                v-if="!isBrowser"
                class="text-h6"
                role="heading"
                aria-level="3">
                {{ t('LabelBookmarksfile') }}
              </div>
              <v-text-field
                v-model="bookmark_file"
                append-icon="mdi-file-document"
                :rules="[validateBookmarksFileGoogle]"
                :label="t('LabelBookmarksfile')"
                :hint="t('DescriptionBookmarksfilegoogle')"
                :persistent-hint="true" />
              <v-text-field
                v-model="passphrase"
                :type="showPassphrase ? 'text' : 'password'"
                class="mt-2"
                :label="t('LabelPassphrase')"
                :hint="t('DescriptionPassphrase')"
                :persistent-hint="true">
                <template #append>
                  <v-icon
                    role="button"
                    tabindex="0"
                    :aria-label="
                      showPassphrase
                        ? t('LabelHidepassword')
                        : t('LabelShowpassword')
                    "
                    @click="showPassphrase = !showPassphrase"
                    @keydown.enter="showPassphrase = !showPassphrase"
                    @keydown.space.prevent="showPassphrase = !showPassphrase">
                    {{ showPassphrase ? 'mdi-eye' : 'mdi-eye-off' }}
                  </v-icon>
                </template>
              </v-text-field>
            </template>

            <template v-if="adapter === 'dropbox'">
              <div
                v-if="!isBrowser"
                class="text-h6"
                role="heading"
                aria-level="3">
                {{ t('LabelBookmarksfile') }}
              </div>
              <v-text-field
                v-model="bookmark_file"
                append-icon="mdi-file-document"
                :rules="[validateBookmarksFileDropbox]"
                :label="t('LabelBookmarksfile')"
                :hint="t('DescriptionBookmarksfiledropbox')"
                :persistent-hint="true" />
              <v-text-field
                v-model="passphrase"
                :type="showPassphrase ? 'text' : 'password'"
                class="mt-2"
                :label="t('LabelPassphrase')"
                :hint="t('DescriptionPassphrase')"
                :persistent-hint="true">
                <template #append>
                  <v-icon
                    role="button"
                    tabindex="0"
                    :aria-label="
                      showPassphrase
                        ? t('LabelHidepassword')
                        : t('LabelShowpassword')
                    "
                    @click="showPassphrase = !showPassphrase"
                    @keydown.enter="showPassphrase = !showPassphrase"
                    @keydown.space.prevent="showPassphrase = !showPassphrase">
                    {{ showPassphrase ? 'mdi-eye' : 'mdi-eye-off' }}
                  </v-icon>
                </template>
              </v-text-field>
            </template>
            <OptionSyncFolder
              v-if="isBrowser"
              v-model="localRoot"
              :ignore-pinned-tabs.sync="ignorePinnedTabs" />
          </v-form>

          <div class="form-buttons pt-4">
            <v-btn @click="currentStep--">
              {{ t('LabelBack') }}
            </v-btn>
            <v-btn
              :disabled="isBrowser ? !localRoot : false"
              color="primary"
              @click="currentStep++">
              {{ t('LabelContinue') }}
            </v-btn>
          </div>
        </v-stepper-content>

        <v-stepper-content
          step="4"
          :class="{ 'profile-fields': isBrowser }">
          <div
            class="headline"
            role="heading"
            aria-level="2">
            {{ t('LabelSyncbehaviorsetup') }}
          </div>
          <v-form>
            <OptionAutoSync v-model="enabled" />
            <OptionSyncOnStartup v-model="syncOnStartupEnabled" />
            <template v-if="isBrowser">
              <OptionSyncIntervalEnabled v-model="syncIntervalEnabled" />
              <OptionSyncInterval
                v-if="syncIntervalEnabled"
                v-model="syncInterval" />
              <OptionNotifyOnly
                :notify-only.sync="notifyOnly"
                :notifications-enabled.sync="notificationsEnabled" />
            </template>
            <OptionSyncStrategy v-model="strategy" />
            <OptionNestedSync
              v-if="isBrowser"
              v-model="nestedSync" />
            <v-switch
              v-if="adapter === 'nextcloud-bookmarks'"
              v-model="clickCountEnabled"
              :aria-label="t('LabelClickcount')"
              :label="t('LabelClickcount')"
              :hint="t('DescriptionClickcount')"
              :persistent-hint="true"
              dense
              class="mt-0 pt-0 mb-4" />
          </v-form>
          <div class="form-buttons">
            <v-btn @click="currentStep--">
              {{ t('LabelBack') }}
            </v-btn>
            <v-btn
              color="primary"
              :loading="creating"
              @click="submitProfile">
              {{ t(isBrowser ? 'LabelAddaccount' : 'LabelContinue') }}
            </v-btn>
          </div>
        </v-stepper-content>

        <v-stepper-content step="5">
          <div
            class="headline"
            role="heading"
            aria-level="2">
            {{ t('LabelAccountcreated') }}
            <v-icon aria-hidden="true">
              mdi-check
            </v-icon>
          </div>
          <v-form>
            <div v-if="isBrowser">
              <p>{{ t('DescriptionAccountcreated') }}</p>
              <v-btn
                color="primary"
                :to="{ name: 'OVERVIEW' }">
                {{ t('LabelReturnOverview') }}
              </v-btn>
            </div>
          </v-form>
        </v-stepper-content>
      </v-stepper-items>
    </v-stepper>
  </v-container>
</template>

<script>
/* globals IS_BROWSER */
import { actions } from '../store/definitions'
import OptionSyncFolder from '../components/OptionSyncFolder'
import OptionSyncInterval from '../components/OptionSyncInterval'
import OptionSyncStrategy from '../components/OptionSyncStrategy'
import OptionNestedSync from '../components/OptionNestedSync'
import OptionFileType from '../components/OptionFileType'
import OptionSyncIntervalEnabled from '../components/OptionSyncIntervalEnabled.vue'
import OptionAutoSync from '../components/OptionAutoSync.vue'
import OptionClientCert from '../components/OptionClientCert.vue'
import OptionSyncOnStartup from '../components/OptionSyncOnStartup.vue'
import OptionNotifyOnly from '../components/OptionNotifyOnly.vue'

export default {
  name: 'NewAccount',
  components: {
    OptionSyncOnStartup,
    OptionNotifyOnly,
    OptionClientCert,
    OptionAutoSync,
    OptionSyncIntervalEnabled,
    OptionFileType,
    OptionNestedSync,
    OptionSyncStrategy,
    OptionSyncInterval,
    OptionSyncFolder,
  },
  inject: { popupLogin: { default: null } },
  data() {
    return {
      currentStep: 0,
      waitingForLogin: false,
      creating: false,
      isServerTestRunning: false,
      serverTestError: '',
      serverTestSuccessful: false,
      loginFlowError: '',
      server: 'https://',
      branch: 'main',
      region: 'us-east-1',
      bucket: '',
      pathStyle: true,
      username: '',
      password: '',
      passphrase: '',
      refreshToken: '',
      bookmark_file: 'bookmarks.xbel',
      bookmark_file_type: 'xbel',
      serverFolder: 'Floccus',
      serverRoot: '',
      localRoot: null,
      syncInterval: 15,
      strategy: 'default',
      enabled: true,
      syncIntervalEnabled: IS_BROWSER,
      syncOnStartupEnabled: false,
      notifyOnly: false,
      notificationsEnabled: false,
      nestedSync: true,
      ignorePinnedTabs: true,
      showPassword: false,
      showPassphrase: false,
      clickCountEnabled: false,
      includeCredentials: false,
      label: '',
      adapter: 'nextcloud-bookmarks',
      predefinedWebdavUrls: {
        [this.t('LabelCustomServer')]: 'https://',
        '1&1 Online-Speicher (DSL)': 'https://sd2dav.1und1.de/',
        '1&1 Online-Speicher (Webhosting)': 'https://webdav.office.1und1.de/',
        blaucloud: 'https://{username}.blaucloud.de/remote.php/webdav/',
        Disroot: 'https://cloud.disroot.org/remote.php/webdav/',
        freenetcloud: 'https://webmail.freenet.de/webdav/',
        'GMX MediaCenter': 'https://webdav.mc.gmx.net/',
        'HiDrive IONOS': 'https://webdav.hidrive.ionos.com/',
        'HiDrive Strato': 'https://webdav.hidrive.strato.com/',
        IceDrive: 'https://webdav.icedrive.io/',
        kDrive: 'https://connect.drive.infomaniak.com/',
        Koofr: 'https://app.koofr.net/dav/Koofr/',
        MagentaCLOUD: 'https://magentacloud.de/remote.php/webdav/',
        'Mailbox.org': 'https://dav.mailbox.org/servlet/webdav.infostore/',
        'pCloud (EU)': 'https://ewebdav.pcloud.com/',
        'pCloud (US)': 'https://webdav.pcloud.com/',
        'WEB.DE Online-Speicher': 'https://webdav.smartdrive.web.de/',
      },
      steps: ['LabelStepService', 'LabelStepName', 'LabelTabConnection', 'LabelTabContent', 'LabelTabSync'],
      adapters: [
        {
          type: 'nextcloud-bookmarks',
          label: this.t('LabelAdapternextcloudfolders'),
          description: this.t('DescriptionAdapternextcloudfolders'),
        },
        {
          type: 'linkwarden',
          label: this.t('LabelAdapterlinkwarden'),
          description: this.t('DescriptionAdapterlinkwarden'),
        },
        {
          type: 'karakeep',
          label: this.t('LabelAdapterKarakeep'),
          description: this.t('DescriptionAdapterKarakeep'),
        },
        {
          type: 'webdav',
          label: this.t('LabelAdapterwebdav'),
          description: this.t('DescriptionAdapterwebdav'),
        },
        {
          type: 's3',
          label: this.t('LabelAdapters3'),
          description: this.t('DescriptionAdapters3'),
        },
        {
          type: 'git',
          label: this.t('LabelAdaptergit'),
          description: this.t('DescriptionAdaptergit'),
        },
        {
          type: 'google-drive',
          label: this.t('LabelAdaptergoogledrive'),
          description: this.t('DescriptionAdaptergoogledrive'),
        },
        {
          type: 'dropbox',
          label: this.t('LabelAdapterdropbox'),
          description: this.t('DescriptionAdapterdropbox'),
        },
      ],
    }
  },
  computed: {
    selectedService() {
      return this.adapters.find(service => service.type === this.adapter)
    },
    isLoginFlowRunning() {
      return this.$store.state.loginFlow.isRunning
    },
    serverisNotHttps() {
      return !this.server.startsWith('https')
        ? this.t('DescriptionNonhttps')
        : ''
    },
  },
  watch: {
    'popupLogin.response': {
      immediate: true,
      handler(response) {
        if (!response) return
        this.popupLogin.response = null
        this.adapter = response.adapter
        this.server = response.server
        this.label = response.label
        this.waitingForLogin = response.waiting
        this.loginFlowError = response.error || ''
        this.serverTestSuccessful = this.adapter === 'nextcloud-bookmarks'
        if (response.result) Object.assign(this, response.result)
        this.currentStep = response.result ? 3 : 2
      },
    },
    serverTestError(error) {
      if (this.isBrowser && error) {
        this.$nextTick(() => this.$el.querySelector('.v-form .v-input.error--text')?.scrollIntoView({ block: 'nearest' }))
      }
    },
    clickCountEnabled() {
      if (this.clickCountEnabled) {
        this.requestHistoryPermissions()
      }
    },
  },
  async mounted() {
    if (this.isBrowser) {
      return
    }
    // The app may have been killed while the user logged in (#2393)
    const pendingLoginFlow = await this.$store.dispatch(
      actions.GET_PENDING_LOGIN_FLOW
    )
    if (!pendingLoginFlow) {
      return
    }
    this.adapter = 'nextcloud-bookmarks'
    this.server = pendingLoginFlow.server
    this.serverTestSuccessful = true
    this.currentStep = 2
    await this.runLoginFlow(actions.RESUME_LOGIN_FLOW)
  },
  beforeDestroy() {
    if (this.waitingForLogin) this.cancelPopupLogin()
  },
  backButton() {
    if (this.currentStep > 0) {
      this.currentStep--
      return true
    }
    this.$router.push({ name: 'HOME' })
  },
  methods: {
    startPopupLogin() {
      if (!this.popupLogin?.send) return false
      this.popupLogin.send({ adapter: this.adapter, label: this.label, server: this.server })
      return true
    },
    cancelPopupLogin() {
      this.popupLogin.send({ cancel: true })
      this.waitingForLogin = false
    },
    async submitProfile() {
      if (this.creating) return
      this.creating = true
      try {
        await this.onCreate()
      } finally {
        this.creating = false
      }
    },
    async onCreate() {
      const accountId = await this.$store.dispatch('CREATE_ACCOUNT', {
        type: this.adapter,
        url: this.server,
        username: this.username,
        password: this.password,
        enabled: this.enabled,
        syncIntervalEnabled: this.syncIntervalEnabled,
        syncOnStartupEnabled: this.syncOnStartupEnabled,
        notifyOnly: this.notifyOnly,
        notificationsEnabled: this.notificationsEnabled,
        label: this.label,
        ...(this.adapter === 'nextcloud-bookmarks' && {
          serverRoot: this.serverRoot,
          clickCountEnabled: this.clickCountEnabled,
        }),
        ...(this.adapter === 'linkwarden' && {
          serverFolder: this.serverFolder,
          // Existing profiles default to false, see LinkwardenConfig#syncOrder
          syncOrder: true,
        }),
        ...(this.adapter === 'karakeep' && { serverFolder: this.serverFolder }),
        ...(this.adapter === 'git' && { branch: this.branch }),
        ...(this.adapter === 's3' && {
          region: this.region,
          bucket: this.bucket,
          pathStyle: this.pathStyle,
        }),
        ...((this.adapter === 'webdav' ||
          this.adapter === 's3' ||
          this.adapter === 'google-drive' ||
          this.adapter === 'dropbox' ||
          this.adapter === 'git') && { bookmark_file: this.bookmark_file }),
        ...((this.adapter === 'webdav' ||
          this.adapter === 's3' ||
          this.adapter === 'google-drive' ||
          this.adapter === 'dropbox' ||
          this.adapter === 'git') && {
          bookmark_file_type: this.bookmark_file_type,
        }),
        ...(this.adapter === 'google-drive' && {
          refreshToken: this.refreshToken,
        }),
        ...(this.adapter === 'dropbox' && { refreshToken: this.refreshToken }),
        ...(this.passphrase && { passphrase: this.passphrase }),
        ...(this.adapter === 'google-drive' &&
          this.passphrase && { password: this.passphrase }),
        ...(this.adapter === 'dropbox' &&
          this.passphrase && { password: this.passphrase }),
        ...(this.adapter === 'webdav' && {
          includeCredentials: this.includeCredentials,
        }),
        ...(this.isBrowser && { localRoot: this.localRoot }),
        syncInterval: this.syncInterval,
        strategy: this.strategy,
        ...(this.isBrowser && { nestedSync: this.nestedSync }),
        ...(this.isBrowser && this.localRoot === 'tabs' && {
          ignorePinnedTabs: this.ignorePinnedTabs,
        }),
      })
      this.currentStep++
      if (!this.isBrowser) {
        setTimeout(() => {
          this.$router.push({ name: 'TREE', params: { accountId } })
          this.$store.dispatch(actions.TRIGGER_SYNC, accountId)
        }, 2000)
      }
    },
    serverErrorMessage(error) {
      return error.message === 'Failed to fetch' ? this.t('Error017') : error.message
    },
    async testNextcloudServer() {
      this.isServerTestRunning = true
      this.serverTestError = ''
      try {
        await this.$store.dispatch(actions.TEST_NEXTCLOUD_SERVER, this.server)
        this.serverTestSuccessful = true
      } catch (e) {
        this.serverTestError = this.serverErrorMessage(e)
      }
      this.isServerTestRunning = false
    },
    async testLinkwardenServer() {
      this.isServerTestRunning = true
      this.serverTestError = ''
      try {
        await this.$store.dispatch(actions.TEST_LINKWARDEN_SERVER, {
          rootUrl: this.server,
          username: this.username,
          token: this.password,
        })
        this.serverTestSuccessful = true
        this.currentStep++
      } catch (e) {
        this.serverTestError = this.serverErrorMessage(e)
      }
      this.isServerTestRunning = false
    },
    async testKarakeepServer() {
      this.isServerTestRunning = true
      this.serverTestError = ''
      try {
        await this.$store.dispatch(actions.TEST_KARAKEEP_SERVER, {
          rootUrl: this.server,
          username: this.username,
          token: this.password,
        })
        this.serverTestSuccessful = true
        this.currentStep++
      } catch (e) {
        this.serverTestError = this.serverErrorMessage(e)
      }
      this.isServerTestRunning = false
    },
    async testWebdavServer() {
      this.isServerTestRunning = true
      this.serverTestError = ''
      try {
        await this.$store.dispatch(actions.TEST_WEBDAV_SERVER, {
          rootUrl: this.server,
          username: this.username,
          password: this.password,
          includeCredentials: this.includeCredentials,
        })
        this.serverTestSuccessful = true
        this.currentStep++
      } catch (e) {
        this.serverTestError = this.serverErrorMessage(e)
      }
      this.isServerTestRunning = false
    },
    async testS3Server() {
      this.isServerTestRunning = true
      this.serverTestError = ''
      try {
        await this.$store.dispatch(actions.TEST_S3_SERVER, {
          url: this.server,
          region: this.region,
          bucket: this.bucket,
          pathStyle: this.pathStyle,
          username: this.username,
          password: this.password,
        })
        this.serverTestSuccessful = true
        this.currentStep++
      } catch (e) {
        this.serverTestError = this.serverErrorMessage(e)
      }
      this.isServerTestRunning = false
    },
    async loginGoogleDrive() {
      if (this.isBrowser) {
        await this.$store.dispatch(actions.REQUEST_NETWORK_PERMISSIONS)
        if (this.startPopupLogin()) return
      }
      const GoogleDriveAdapter = (
        await import('../../lib/adapters/GoogleDrive')
      ).default
      try {
        const { refresh_token, username } = await GoogleDriveAdapter.authorize()
        if (refresh_token) {
          this.authorized = true
          this.refreshToken = refresh_token
          this.username = username
          this.currentStep++
        }
      } catch (e) {
        this.loginFlowError = e.message
      }
    },
    async loginDropbox() {
      if (this.isBrowser) {
        await this.$store.dispatch(actions.REQUEST_NETWORK_PERMISSIONS)
        if (this.startPopupLogin()) return
      }
      const DropboxAdapter = (await import('../../lib/adapters/Dropbox'))
        .default
      try {
        const { refresh_token, username } = await DropboxAdapter.authorize()
        if (refresh_token) {
          this.authorized = true
          this.refreshToken = refresh_token
          this.username = username
          this.currentStep++
        }
      } catch (e) {
        this.loginFlowError = e.message
      }
    },
    onFlowStart() {
      if (this.startPopupLogin()) return
      return this.runLoginFlow(actions.START_LOGIN_FLOW)
    },
    async runLoginFlow(action) {
      this.loginFlowError = null
      try {
        const credentials = await this.$store.dispatch(action, this.server)
        this.username = credentials.username
        this.password = credentials.password
        this.currentStep++
      } catch (e) {
        this.loginFlowError = e.message
      }
    },
    async onFlowStop() {
      await this.$store.dispatch('STOP_LOGIN_FLOW')
    },
    validateServerRoot(path) {
      return (
        !path ||
        path === '/' ||
        (path[0] === '/' && path[path.length - 1] !== '/')
      )
    },
    validateUrl(str) {
      try {
        const u = new URL(str)
        return Boolean(u) && u.protocol.startsWith('http')
      } catch (e) {
        return false
      }
    },
    validateBookmarksFile(path) {
      return path[0] !== '/' && path[path.length - 1] !== '/'
    },
    validateBucket(name) {
      return Boolean(name) && !name.includes('/')
    },
    validateBookmarksFileGoogle(path) {
      return !path.includes('/')
    },
    validateBookmarksFileDropbox(path) {
      return !path.includes('/')
    },
    requestHistoryPermissions() {
      this.$store.dispatch(actions.REQUEST_HISTORY_PERMISSIONS)
    },
  },
}
</script>

<style scoped>
.setup-page {
  padding: 16px;
}

#app .setup-wizard {
  border-radius: var(--card-radius);
  corner-shape: var(--corner);
  box-shadow: var(--card-shadow);
}

.setup-steps {
  display: flex;
  gap: 10px;
  padding: 16px;
  list-style: none;
  border-bottom: 1px solid var(--line);
}

.setup-steps li {
  flex: 1 0 auto;
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--muted);
  font-size: 13px;
}

.setup-steps span,
.setup-steps .v-icon {
  display: grid;
  place-items: center;
  width: 21px;
  height: 21px;
  border-radius: 50%;
  background: var(--paper);
  font-size: 12px;
  color: inherit;
}

.setup-steps .reached {
  color: var(--brand);
}

.setup-steps .reached span,
.setup-steps .reached .v-icon {
  background: var(--brand);
  color: white;
}

.setup-wizard .headline {
  font: 650 18px/1.5 -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif !important;
  color: var(--ink);
}

.setup-wizard .service-selector ::v-deep .v-input--radio-group__input {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.setup-wizard .service-selector .v-radio {
  border: 1px solid var(--line);
  border-radius: 11px;
  margin: 0;
  padding: 12px;
}

.setup-wizard .service-selector .heading {
  font-size: 14px;
  color: var(--ink);
  font-weight: 550;
}

.setup-wizard .service-active .v-radio {
  border-color: #7fa7ff;
  background: #f1f6ff;
}

.setup-wizard .service-active .heading {
  color: var(--brand);
}

.service-description {
  font-size: 13px;
  line-height: 1.7;
  color: var(--muted);
  padding: 12px 14px;
  background: var(--paper);
  border-radius: 12px;
}

.setup-wizard .form-buttons {
  margin-top: 12px;
}

.options {
  max-width: 600px;
  margin: 0 auto;
}

.form-buttons {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  padding-top: 8px;
  padding-bottom: 8px;
}

.v-stepper__content {
  margin-left: 0;
  margin-right: 0;
  padding-left: 0;
  padding-right: 0;
}

.v-stepper__content .v-form,
.v-stepper__content .headline,
.v-stepper__content .form-buttons {
  padding-left: 24px;
  padding-right: 24px;
}

.headline {
  margin-bottom: 16px;
}

/* Keep the current step and the navigation visible in the toolbar popup.
 * Size to content on short steps. Only the form scrolls on long steps. */
@media (max-width: 600px) {
  .setup-page {
    padding: 10px 14px 14px;
  }

  .setup-steps {
    justify-content: space-between;
    padding: 12px 15px;
    gap: 4px;
    background: #f9fbff;
  }

  .setup-steps li {
    flex: none;
    gap: 4px;
    font-size: 12px;
  }

  .setup-steps li[aria-current] {
    font-weight: 600;
  }

  .setup-steps span,
  .setup-steps .v-icon {
    width: 19px;
    height: 19px;
    background: #e8edf6;
  }

  .setup-steps .reached span,
  .setup-steps .reached .v-icon {
    background: var(--brand);
  }

  .setup-wizard .v-stepper__content {
    padding: 0;
  }

  .setup-wizard ::v-deep .v-stepper__wrapper {
    display: flex;
    flex-direction: column;
    max-height: 368px;
  }

  #app .setup-wizard .headline {
    flex: none;
    padding: 13px 16px 0;
    font-size: 15px !important;
    margin: 0;
  }

  .setup-wizard .v-form {
    min-height: 0;
    overflow: auto;
    overscroll-behavior: contain;
    padding: 10px 16px 12px;
  }

  .setup-wizard .profile-fields ::v-deep .v-form > .v-text-field {
    padding: 24px 0 3px;
  }

  .setup-wizard .profile-fields ::v-deep .v-form > .v-text-field .v-input__slot {
    min-height: 34px;
    margin-bottom: 2px;
  }

  .setup-wizard .profile-fields ::v-deep .v-text-field .v-label {
    top: -25px;
  }

  .setup-wizard .service-selector {
    margin: 0;
    padding: 0;
  }

  .setup-wizard .service-selector ::v-deep .v-input--radio-group__input {
    gap: 7px;
  }

  .setup-wizard .service-selector .v-radio {
    padding: 6px 9px;
    min-height: 38px;
    border-radius: 12px;
  }

  .setup-wizard .service-selector ::v-deep .v-icon {
    font-size: 19px;
  }

  .setup-wizard .service-selector ::v-deep .v-input--selection-controls__input {
    margin-right: 3px;
    width: 21px;
  }

  .setup-wizard .service-selector .heading {
    font-size: 13px;
  }

  .service-description {
    margin-top: 10px;
    padding: 8px 10px;
    font-size: 12px;
    line-height: 1.55;
  }

  .setup-wizard .form-buttons {
    flex: none;
    margin: 0;
    padding: 10px 16px !important;
    border-top: 1px solid var(--line);
  }

  .setup-wizard .form-buttons .v-btn {
    min-width: 85px;
    height: 34px;
    font-size: 13px;
  }

  .setup-wizard .form-buttons .v-btn:not(.primary, .v-btn--disabled) {
    background: #f0f4fb;
    color: var(--brand);
    border-radius: 999px;
  }

  .setup-wizard .form-buttons .v-icon {
    font-size: 17px;
    margin-right: 4px;
  }
}

@media (max-width: 600px) and (max-device-height: 689px) {
  .service-description .caption {
    display: none;
  }
}

@media (max-width: 600px) and (min-device-height: 690px) {
  .setup-wizard ::v-deep .v-stepper__wrapper {
    max-height: 434px;
  }
}
</style>
