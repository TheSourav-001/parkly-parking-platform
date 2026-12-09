<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppButton from '../../components/common/AppButton.vue'
import AppInput from '../../components/common/AppInput.vue'
import Icon from '../../components/icons/Icon.vue'
import FacilityLocationPicker from '../../components/operator/FacilityLocationPicker.vue'
import { operatorService } from '../../services/operatorService'
import { operatorPreviewNotice } from '../../services/operatorPreview'

const route = useRoute()
const router = useRouter()
const facilities = ref([])
const facilityMeta = ref({ current_page: 1, total: 0, last_page: 1 })
const isLoading = ref(true)
const isSaving = ref(false)
const isLoadingLocations = ref(false)
const isLocating = ref(false)
const errorMessage = ref('')
const noticeMessage = ref('')
const modalOpen = ref(false)
const editingFacility = ref(null)
const formError = ref('')
const locationError = ref('')
const geolocationError = ref('')
const locationsReady = ref(false)
const mapPickerOpen = ref(false)
const selectedVehicleTypes = ref([])
const vehicleTypeError = ref('')
const divisions = ref([])
const districts = ref([])
const thanas = ref([])
const areas = ref([])
const operatorPreviewMode = operatorService.isPreviewMode()
let locationRequestId = 0

const supportedVehicleTypes = [
  { id: 'motorcycle', name: 'Motorcycle', icon: 'bike' },
  { id: 'car', name: 'Car', icon: 'car' },
  { id: 'suv', name: 'SUV', icon: 'suv' },
  { id: 'microbus', name: 'Microbus', icon: 'car' },
  { id: 'truck', name: 'Truck', icon: 'truck' },
]

const emptyForm = () => ({
  name: '',
  address_text: '',
  contact_number: '',
  latitude: '',
  longitude: '',
  description: '',
  division_id: '',
  district_id: '',
  thana_id: '',
  area_id: '',
})
const form = reactive(emptyForm())

const facilityCountLabel = computed(() => {
  const count = facilityMeta.value.total
  return `${count} ${count === 1 ? 'facility' : 'facilities'} owned`
})

const facilityCards = computed(() => facilities.value.map((facility) => {
  const totals = capacity(facility)
  const vehicleTypeCount = new Set(
    (facility.vehicle_rates || []).map(rate => rate.vehicle_type?.id).filter(Boolean),
  ).size
  return {
    ...facility,
    capacityTotal: totals.total,
    capacityAvailable: totals.available,
    capacityFill: totals.total ? Math.min(100, (totals.available / totals.total) * 100) : 0,
    vehicleTypeCount,
  }
}))

const mapCoordinates = computed({
  get: () => ({ latitude: form.latitude, longitude: form.longitude }),
  set: (coordinates) => {
    form.latitude = coordinates.latitude
    form.longitude = coordinates.longitude
  },
})

function errorText(error, fallback) {
  return error.response?.data?.message || error.message || fallback
}

function locationName(location) {
  return location?.name_en || location?.name || location?.name_bn || ''
}

async function loadFacilities(page = 1) {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const response = await operatorService.getFacilities({ page, per_page: 12 })
    facilities.value = response.data || []
    facilityMeta.value = response.meta || { current_page: 1, total: facilities.value.length, last_page: 1 }
  } catch (error) {
    errorMessage.value = errorText(error, 'Could not load your facilities.')
  } finally {
    isLoading.value = false
  }
}

async function loadLocationsForForm(facility = null) {
  const requestId = ++locationRequestId
  isLoadingLocations.value = true
  locationError.value = ''
  locationsReady.value = false
  divisions.value = []
  districts.value = []
  thanas.value = []
  areas.value = []

  try {
    const nextDivisions = await operatorService.getLocationDivisions()
    if (requestId !== locationRequestId) return
    divisions.value = nextDivisions
    form.division_id = facility?.division_id ? String(facility.division_id) : ''
    if (form.division_id) {
      const nextDistricts = await operatorService.getLocationDistricts(form.division_id)
      if (requestId !== locationRequestId) return
      districts.value = nextDistricts
    }

    form.district_id = facility?.district_id ? String(facility.district_id) : ''
    if (form.district_id) {
      const nextThanas = await operatorService.getLocationThanas(form.district_id)
      if (requestId !== locationRequestId) return
      thanas.value = nextThanas
    }

    form.thana_id = facility?.thana_id ? String(facility.thana_id) : ''
    if (form.thana_id) {
      const nextAreas = await operatorService.getLocationAreas(form.thana_id)
      if (requestId !== locationRequestId) return
      areas.value = nextAreas
    }

    form.area_id = facility?.area_id ? String(facility.area_id) : ''
    locationsReady.value = true
  } catch (error) {
    if (requestId === locationRequestId) {
      locationError.value = errorText(error, 'Could not load the location list.')
    }
  } finally {
    if (requestId === locationRequestId) isLoadingLocations.value = false
  }
}

async function openCreate() {
  editingFacility.value = null
  Object.assign(form, emptyForm())
  formError.value = ''
  locationError.value = ''
  selectedVehicleTypes.value = []
  vehicleTypeError.value = ''
  mapPickerOpen.value = false
  modalOpen.value = true
  await loadLocationsForForm()
}

async function openEdit(facility) {
  editingFacility.value = facility
  Object.assign(form, {
    name: facility.name || '',
    address_text: facility.address_text || '',
    contact_number: facility.contact_number || '',
    latitude: facility.latitude ?? '',
    longitude: facility.longitude ?? '',
    description: facility.description || '',
    division_id: '',
    district_id: '',
    thana_id: '',
    area_id: '',
  })
  formError.value = ''
  locationError.value = ''
  selectedVehicleTypes.value = []
  vehicleTypeError.value = ''
  mapPickerOpen.value = false
  modalOpen.value = true
  await loadLocationsForForm(facility)
}

async function onDivisionChange() {
  const requestId = ++locationRequestId
  form.district_id = ''
  form.thana_id = ''
  form.area_id = ''
  districts.value = []
  thanas.value = []
  areas.value = []
  locationError.value = ''
  if (!form.division_id) {
    locationsReady.value = true
    isLoadingLocations.value = false
    return
  }

  isLoadingLocations.value = true
  locationsReady.value = false
  try {
    const nextDistricts = await operatorService.getLocationDistricts(form.division_id)
    if (requestId !== locationRequestId) return
    districts.value = nextDistricts
    locationsReady.value = true
  } catch (error) {
    if (requestId === locationRequestId) {
      locationError.value = errorText(error, 'Could not load districts for this division.')
    }
  } finally {
    if (requestId === locationRequestId) isLoadingLocations.value = false
  }
}

async function onDistrictChange() {
  const requestId = ++locationRequestId
  form.thana_id = ''
  form.area_id = ''
  thanas.value = []
  areas.value = []
  locationError.value = ''
  if (!form.district_id) {
    locationsReady.value = true
    isLoadingLocations.value = false
    return
  }

  isLoadingLocations.value = true
  locationsReady.value = false
  try {
    const nextThanas = await operatorService.getLocationThanas(form.district_id)
    if (requestId !== locationRequestId) return
    thanas.value = nextThanas
    locationsReady.value = true
  } catch (error) {
    if (requestId === locationRequestId) {
      locationError.value = errorText(error, 'Could not load thanas for this district.')
    }
  } finally {
    if (requestId === locationRequestId) isLoadingLocations.value = false
  }
}

async function onThanaChange() {
  const requestId = ++locationRequestId
  form.area_id = ''
  areas.value = []
  locationError.value = ''
  if (!form.thana_id) {
    locationsReady.value = true
    isLoadingLocations.value = false
    return
  }

  isLoadingLocations.value = true
  locationsReady.value = false
  try {
    const nextAreas = await operatorService.getLocationAreas(form.thana_id)
    if (requestId !== locationRequestId) return
    areas.value = nextAreas
    locationsReady.value = true
  } catch (error) {
    if (requestId === locationRequestId) {
      locationError.value = errorText(error, 'Could not load areas for this thana.')
    }
  } finally {
    if (requestId === locationRequestId) isLoadingLocations.value = false
  }
}

function useCurrentLocation() {
  geolocationError.value = ''
  if (!navigator.geolocation) {
    geolocationError.value = 'This browser does not support location access.'
    return
  }

  isLocating.value = true
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      form.latitude = coords.latitude.toFixed(7)
      form.longitude = coords.longitude.toFixed(7)
      mapPickerOpen.value = true
      isLocating.value = false
    },
    () => {
      geolocationError.value = 'Could not read your location. Check browser permission or choose a point on the map.'
      isLocating.value = false
    },
    { enableHighAccuracy: true, timeout: 10000 },
  )
}

function closeModal() {
  if (!isSaving.value) {
    modalOpen.value = false
    locationRequestId += 1
    isLoadingLocations.value = false
  }
}

function validateVehicleTypeSelection() {
  if (editingFacility.value || selectedVehicleTypes.value.length) {
    vehicleTypeError.value = ''
    return true
  }

  vehicleTypeError.value = 'Select at least one vehicle type to continue.'
  return false
}

async function saveFacility() {
  if (isSaving.value) return
  isSaving.value = true
  formError.value = ''

  if (!validateVehicleTypeSelection()) {
    isSaving.value = false
    return
  }

  const latitude = Number(form.latitude)
  const longitude = Number(form.longitude)
  if (!form.latitude || !form.longitude
    || !Number.isFinite(latitude) || latitude < -90 || latitude > 90
    || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    formError.value = 'Enter valid coordinates: latitude from -90 to 90 and longitude from -180 to 180.'
    isSaving.value = false
    return
  }

  const payload = {
    name: form.name.trim(),
    address_text: form.address_text.trim(),
    contact_number: form.contact_number.trim() || null,
    latitude,
    longitude,
    description: form.description.trim() || null,
  }
  if (locationsReady.value) {
    const locationId = form.area_id || form.thana_id || form.district_id || form.division_id
    payload.location_id = locationId ? Number(locationId) : null
    payload.division_id = form.division_id ? Number(form.division_id) : null
    payload.district_id = form.district_id ? Number(form.district_id) : null
    payload.thana_id = form.thana_id ? Number(form.thana_id) : null
    payload.area_id = form.area_id ? Number(form.area_id) : null
  }

  try {
    if (editingFacility.value) {
      await operatorService.updateFacility(editingFacility.value.id, payload)
      noticeMessage.value = 'Facility details updated.'
    } else {
      await operatorService.createFacility(payload)
      noticeMessage.value = 'Facility created. It will remain inactive until platform approval.'
    }
    modalOpen.value = false
    await loadFacilities(editingFacility.value ? facilityMeta.value.current_page : 1)
  } catch (error) {
    const messages = error.response?.data?.errors
    formError.value = messages
      ? Object.values(messages).flat().join(' ')
      : errorText(error, 'Could not save facility details.')
  } finally {
    isSaving.value = false
  }
}

function capacity(facility) {
  return (facility.availability || []).reduce((result, item) => {
    result.total += Number(item.total_slots) || 0
    result.available += Number(item.available_slots) || 0
    return result
  }, { total: 0, available: 0 })
}

function goToFacilityPage(page) {
  loadFacilities(page)
}

function formatRate(rate) {
  const amount = Number(rate.rate_amount)
  return `${rate.currency || 'BDT'} ${Number.isFinite(amount) ? amount.toFixed(2) : rate.rate_amount} / ${rate.rate_unit}`
}

onMounted(async () => {
  if (route.query.new === '1') {
    openCreate()
    const query = { ...route.query }
    delete query.new
    router.replace({ query })
  }
  await loadFacilities()
})
</script>

<template>
  <section class="operator-facilities">
    <div class="page-heading-row">
      <div>
        <p class="eyebrow">YOUR PARKING NETWORK</p>
        <h2>My facilities</h2>
        <p class="muted-copy">{{ facilityCountLabel }} · Manage details, pricing, and reported capacity.</p>
      </div>
      <AppButton variant="primary" @click="openCreate">
        <Icon name="plus" />
        Add facility
      </AppButton>
    </div>

    <div v-if="operatorPreviewMode" class="preview-data-banner" role="note">
      <strong>PREVIEW DATA</strong>
      <span>{{ operatorPreviewNotice }}</span>
    </div>

    <div v-if="noticeMessage" class="notice-banner" role="status">
      <Icon name="check" />
      <span>{{ noticeMessage }}</span>
      <button type="button" aria-label="Dismiss message" @click="noticeMessage = ''">×</button>
    </div>

    <div v-if="errorMessage" class="notice-banner is-error" role="alert">
      <span>{{ errorMessage }}</span>
      <button type="button" @click="loadFacilities">Retry</button>
    </div>

    <div v-if="isLoading" class="facility-grid" aria-label="Loading facilities">
      <div v-for="item in 4" :key="item" class="facility-skeleton" />
    </div>

    <template v-else-if="facilities.length">
      <div class="facility-grid">
      <article v-for="facility in facilityCards" :key="facility.id" class="facility-card">
        <div class="facility-card-head">
          <div class="facility-avatar"><Icon name="building" /></div>
          <span class="facility-status" :class="{ 'is-active': facility.is_active }">
            <i />
            {{ facility.is_active ? 'Publicly active' : 'Inactive' }}
          </span>
        </div>

        <div class="facility-title-block">
          <h3>{{ facility.name }}</h3>
          <p><Icon name="pin" /> {{ facility.address_text }}</p>
          <span v-if="facility.location?.name" class="location-name">{{ facility.location.name }}</span>
        </div>

        <div v-if="!facility.is_active" class="approval-note">
          This facility is not publicly listed. Activation is managed by Parkly.
        </div>

        <div class="facility-summary-grid">
          <div>
            <span class="summary-label">Available spaces</span>
            <strong>{{ facility.capacityAvailable }} <small>/ {{ facility.capacityTotal }} total</small></strong>
            <span class="capacity-meter" role="img" :aria-label="`${facility.capacityAvailable} of ${facility.capacityTotal} spaces available`">
              <i :style="{ width: `${facility.capacityFill}%` }" />
            </span>
          </div>
          <div>
            <span class="summary-label">Vehicle types</span>
            <strong>{{ facility.vehicleTypeCount }}</strong>
          </div>
        </div>

        <div class="facility-rates">
          <div class="rates-head">
            <span>Pricing</span>
            <RouterLink :to="{ path: '/operator/availability', query: { facility_id: facility.id } }">
              Manage
            </RouterLink>
          </div>
          <p v-if="facility.vehicle_rates?.length">
            <span v-for="rate in facility.vehicle_rates.slice(0, 3)" :key="rate.id" class="rate-line">
              <span>{{ rate.vehicle_type?.name || 'Vehicle' }}</span>
              <strong>{{ formatRate(rate) }}</strong>
            </span>
            <span v-if="facility.vehicle_rates.length > 3" class="additional-rates">
              + {{ facility.vehicle_rates.length - 3 }} more rates
            </span>
          </p>
          <p v-else class="no-rates">No vehicle rates recorded yet.</p>
        </div>

        <div class="facility-actions">
          <AppButton variant="secondary" size="sm" @click="openEdit(facility)">
            <Icon name="settings" />
            Edit details
          </AppButton>
          <RouterLink :to="{ path: '/operator/availability', query: { facility_id: facility.id } }" class="manage-link">
            Pricing & slots <Icon name="arrow" />
          </RouterLink>
        </div>
      </article>
      </div>

      <div v-if="facilityMeta.last_page > 1" class="facility-pagination">
        <span>Page {{ facilityMeta.current_page }} of {{ facilityMeta.last_page }}</span>
        <div>
          <AppButton
            variant="secondary"
            size="sm"
            :disabled="isLoading || facilityMeta.current_page <= 1"
            @click="goToFacilityPage(facilityMeta.current_page - 1)"
          >
            Previous
          </AppButton>
          <AppButton
            variant="secondary"
            size="sm"
            :disabled="isLoading || facilityMeta.current_page >= facilityMeta.last_page"
            @click="goToFacilityPage(facilityMeta.current_page + 1)"
          >
            Next
          </AppButton>
        </div>
      </div>
    </template>

    <div v-else class="facilities-empty">
      <span class="empty-illustration"><Icon name="building" /></span>
      <h3>Start with your first facility</h3>
      <p>Add the facility’s location and contact details. New facilities stay inactive until reviewed by Parkly.</p>
      <AppButton variant="primary" @click="openCreate">
        <Icon name="plus" />
        Add a facility
      </AppButton>
    </div>

    <div v-if="modalOpen" class="modal-backdrop" @click.self="closeModal">
      <section class="facility-modal" role="dialog" aria-modal="true" :aria-labelledby="'facility-modal-title'">
        <div class="modal-heading">
          <div>
            <p class="eyebrow">{{ editingFacility ? 'FACILITY DETAILS' : 'NEW LOCATION' }}</p>
            <h3 id="facility-modal-title">{{ editingFacility ? 'Edit facility' : 'Add a facility' }}</h3>
            <p class="modal-description">Add the details drivers need to find and contact your parking facility.</p>
          </div>
          <button type="button" class="modal-close" aria-label="Close dialog" @click="closeModal">×</button>
        </div>

        <div v-if="formError" class="form-error" role="alert">{{ formError }}</div>
        <form class="facility-form" @submit.prevent="saveFacility" @invalid.capture="validateVehicleTypeSelection">
          <section class="form-section">
            <div class="form-section-heading">
              <span class="form-section-number">01</span>
              <div>
                <h4>Basic Information</h4>
                <p>Give your facility a clear name and a short introduction for drivers.</p>
              </div>
            </div>
            <AppInput
              id="operator-facility-name"
              v-model="form.name"
              label="Facility name"
              placeholder="e.g. Gulshan Central Parking"
              required
            />
            <div class="form-textarea-field">
              <label class="form-label" for="operator-facility-description">
                Description <span class="optional-label">Optional</span>
              </label>
              <textarea
                id="operator-facility-description"
                v-model="form.description"
                rows="3"
                placeholder="What should drivers know about this facility?"
              />
            </div>
          </section>

          <section class="form-section">
            <div class="form-section-heading">
              <span class="form-section-number">02</span>
              <div>
                <h4>Facility Location</h4>
                <p>Enter the street address and select the closest matching area.</p>
              </div>
            </div>
            <div class="form-textarea-field">
              <label class="form-label" for="operator-facility-address">Street address <span>*</span></label>
              <textarea
                id="operator-facility-address"
                v-model="form.address_text"
                rows="2"
                placeholder="Building, road, and nearby landmark"
                required
              />
            </div>
            <div class="form-two-col location-select-grid">
              <label class="form-select-field">
                <span>Division</span>
                <select v-model="form.division_id" :disabled="isLoadingLocations" @change="onDivisionChange">
                  <option value="">Select division</option>
                  <option v-for="division in divisions" :key="division.id" :value="String(division.id)">{{ locationName(division) }}</option>
                </select>
              </label>
              <label class="form-select-field">
                <span>District</span>
                <select v-model="form.district_id" :disabled="isLoadingLocations || !form.division_id" @change="onDistrictChange">
                  <option value="">Select district</option>
                  <option v-for="district in districts" :key="district.id" :value="String(district.id)">{{ locationName(district) }}</option>
                </select>
              </label>
              <label class="form-select-field">
                <span>Thana</span>
                <select v-model="form.thana_id" :disabled="isLoadingLocations || !form.district_id" @change="onThanaChange">
                  <option value="">Select thana</option>
                  <option v-for="thana in thanas" :key="thana.id" :value="String(thana.id)">{{ locationName(thana) }}</option>
                </select>
              </label>
              <label class="form-select-field">
                <span>Area</span>
                <select v-model="form.area_id" :disabled="isLoadingLocations || !form.thana_id">
                  <option value="">Select area</option>
                  <option v-for="area in areas" :key="area.id" :value="String(area.id)">{{ locationName(area) }}</option>
                </select>
              </label>
            </div>
            <p v-if="locationError" class="location-error" role="alert">{{ locationError }}</p>
            <p v-else-if="isLoadingLocations" class="location-helper">Loading Parkly location options…</p>
            <p v-else class="location-helper">Location options come from Parkly’s location directory. You can leave them blank if no area is available.</p>
          </section>

          <section class="form-section">
            <div class="form-section-heading">
              <span class="form-section-number">03</span>
              <div>
                <h4>Map coordinates</h4>
                <p>Set the entrance location using the map picker or enter coordinates directly.</p>
              </div>
            </div>
            <div class="form-two-col">
              <AppInput
                id="operator-facility-latitude"
                v-model="form.latitude"
                label="Latitude"
                type="number"
                placeholder="e.g. 23.7808"
                hint="Geographic position from north to south (−90 to 90)."
                required
              />
              <AppInput
                id="operator-facility-longitude"
                v-model="form.longitude"
                label="Longitude"
                type="number"
                placeholder="e.g. 90.4178"
                hint="Geographic position from east to west (−180 to 180)."
                required
              />
            </div>
            <div class="map-picker-actions">
              <AppButton variant="secondary" type="button" size="sm" @click="mapPickerOpen = !mapPickerOpen">
                <Icon name="pin" />
                {{ mapPickerOpen ? 'Hide map' : 'Choose on map' }}
              </AppButton>
              <AppButton variant="ghost" type="button" size="sm" :loading="isLocating" @click="useCurrentLocation">
                Use my current location
              </AppButton>
            </div>
            <p v-if="geolocationError" class="location-error" role="alert">{{ geolocationError }}</p>
            <p class="location-helper">Current location asks for browser permission. Use it only when you are at the facility.</p>
            <FacilityLocationPicker
              v-if="mapPickerOpen"
              v-model="mapCoordinates"
              class="facility-map-picker"
            />
          </section>

          <section class="form-section">
            <div class="form-section-heading">
              <span class="form-section-number">04</span>
              <div>
                <h4>Facility Contact Information</h4>
                <p>Provide a phone number drivers can use to reach the facility.</p>
              </div>
            </div>
            <AppInput
              id="operator-facility-phone"
              v-model="form.contact_number"
              label="Contact phone number"
              type="tel"
              placeholder="e.g. +880 1XXX-XXXXXX"
              hint="Optional. Leave blank if you do not want to share a contact number."
              class="contact-field"
            />
          </section>

          <section v-if="!editingFacility" class="form-section">
            <div class="form-section-heading">
              <span class="form-section-number">05</span>
              <div>
                <h4>Supported Vehicle Types</h4>
                <p>Select the vehicle types your facility can accommodate.</p>
              </div>
            </div>
            <p id="supported-vehicle-types-help" class="vehicle-type-helper">
              Choose one or more options. This is a local form selection only; vehicle types, rates, and availability are not saved yet.
            </p>
            <fieldset
              class="vehicle-type-fieldset"
              :aria-describedby="vehicleTypeError
                ? 'supported-vehicle-types-help supported-vehicle-types-error'
                : 'supported-vehicle-types-help'"
            >
              <legend class="vehicle-type-legend">Select supported vehicle types</legend>
              <div class="vehicle-type-grid">
                <label
                  v-for="vehicle in supportedVehicleTypes"
                  :key="vehicle.id"
                  class="vehicle-type-option"
                  :class="{ 'is-selected': selectedVehicleTypes.includes(vehicle.id) }"
                >
                  <input
                    v-model="selectedVehicleTypes"
                    type="checkbox"
                    :value="vehicle.id"
                    :aria-invalid="Boolean(vehicleTypeError)"
                    @change="vehicleTypeError = ''"
                  />
                  <span class="vehicle-type-icon"><Icon :name="vehicle.icon" /></span>
                  <span class="vehicle-type-name">{{ vehicle.name }}</span>
                  <span class="vehicle-type-check" aria-hidden="true">
                    <Icon v-if="selectedVehicleTypes.includes(vehicle.id)" name="check" />
                  </span>
                </label>
              </div>
            </fieldset>
            <p
              v-if="vehicleTypeError"
              id="supported-vehicle-types-error"
              class="vehicle-type-error"
              role="alert"
            >
              {{ vehicleTypeError }}
            </p>
          </section>

          <div v-if="!editingFacility" class="approval-disclaimer">
            <Icon name="info" />
            <p>New facilities are saved as inactive and stay out of public search until Parkly activates them. Set vehicle rates and capacity separately in Pricing & Availability after creation.</p>
          </div>
          <p v-if="operatorPreviewMode" class="preview-save-note">{{ operatorPreviewNotice }}</p>
          <div class="modal-actions">
            <AppButton variant="secondary" type="button" :disabled="isSaving" @click="closeModal">Cancel</AppButton>
            <AppButton variant="primary" type="submit" :loading="isSaving" :disabled="operatorPreviewMode || isLoadingLocations">
              {{ editingFacility ? 'Save changes' : 'Create facility' }}
            </AppButton>
          </div>
        </form>
      </section>
    </div>
  </section>
</template>

<style scoped>
.operator-facilities {
  display: grid;
  gap: 23px;
}

.page-heading-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
}

.eyebrow {
  margin: 0 0 7px;
  color: var(--color-primary);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: .13em;
}

.page-heading-row h2 {
  margin: 0;
  font-size: clamp(24px, 3vw, 32px);
  letter-spacing: -.04em;
}

.muted-copy {
  margin: 7px 0 0;
  color: var(--color-text-muted);
  font-size: 13px;
  line-height: 1.5;
}

.facility-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 16px;
}

.preview-data-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid color-mix(in srgb, var(--color-primary) 24%, var(--color-border));
  border-radius: 12px;
  color: var(--color-text-muted);
  background: color-mix(in srgb, var(--color-primary) 6%, var(--color-surface));
  font-size: 11px;
  line-height: 1.5;
}

.preview-data-banner strong {
  flex: 0 0 auto;
  color: var(--color-primary);
  font-size: 9px;
  letter-spacing: .08em;
}

.facility-card,
.facilities-empty {
  border: 1px solid var(--color-border);
  border-radius: 15px;
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.facility-card {
  min-width: 0;
  padding: 19px;
  transition: border-color .18s ease, box-shadow .18s ease, transform .18s ease;
}

.facility-card:hover {
  border-color: color-mix(in srgb, var(--color-primary) 30%, var(--color-border));
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}

.facility-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.facility-avatar,
.empty-illustration {
  display: grid;
  width: 43px;
  height: 43px;
  place-items: center;
  border-radius: 13px;
  color: var(--color-primary);
  background: var(--color-primary-light);
}

.facility-avatar .parkly-sprite-icon {
  width: 21px;
}

.facility-status {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 9px;
  border-radius: 99px;
  color: var(--color-text-muted);
  background: rgba(234, 179, 8, .14);
  font-size: 10px;
  font-weight: 700;
}

.facility-status i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.facility-status.is-active {
  color: var(--color-success);
  background: color-mix(in srgb, var(--color-success) 12%, transparent);
}

.facility-title-block {
  margin: 17px 0;
}

.facility-title-block h3 {
  margin: 0;
  font-size: 17px;
  letter-spacing: -.025em;
}

.facility-title-block p {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  margin: 7px 0 0;
  color: var(--color-text-muted);
  font-size: 12px;
  line-height: 1.5;
}

.location-name {
  display: inline-flex;
  margin: 9px 0 0 21px;
  padding: 4px 8px;
  border-radius: 999px;
  color: var(--color-primary);
  background: var(--color-primary-light);
  font-size: 10px;
  font-weight: 650;
}

.facility-title-block .parkly-sprite-icon {
  width: 14px;
  flex: 0 0 14px;
}

.approval-note {
  margin-bottom: 14px;
  padding: 10px 11px;
  border: 1px solid rgba(234, 179, 8, .22);
  border-radius: 9px;
  color: var(--color-text-muted);
  background: rgba(234, 179, 8, .07);
  font-size: 10px;
  line-height: 1.5;
}

.facility-summary-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.facility-summary-grid > div {
  display: grid;
  gap: 6px;
  padding: 12px;
  border-radius: 10px;
  background: var(--color-surface-subtle);
}

.summary-label {
  color: var(--color-text-muted);
  font-size: 11px;
}

.facility-summary-grid strong {
  font-size: 18px;
}

.facility-summary-grid small {
  color: var(--color-text-muted);
  font-size: 11px;
  font-weight: 500;
}

.capacity-meter {
  height: 5px;
  overflow: hidden;
  border-radius: 99px;
  background: var(--color-border);
}

.capacity-meter i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--color-primary), #34d399);
}

.facility-rates {
  padding: 15px 0 13px;
  border-bottom: 1px solid var(--color-border);
}

.rates-head {
  display: flex;
  justify-content: space-between;
  color: var(--color-text-muted);
  font-size: 10px;
  font-weight: 700;
}

.rates-head a {
  color: var(--color-primary);
  text-decoration: none;
}

.facility-rates p {
  display: grid;
  gap: 8px;
  margin: 11px 0 0;
}

.rate-line {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 10px;
}

.rate-line > span,
.no-rates,
.additional-rates {
  color: var(--color-text-muted);
}

.rate-line strong {
  font-size: 10px;
}

.no-rates,
.additional-rates {
  font-size: 10px;
}

.facility-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 14px;
}

.facility-actions :deep(.parkly-button) {
  gap: 7px;
  font-size: 10px;
}

.facility-actions :deep(.parkly-sprite-icon) {
  width: 15px;
}

.manage-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--color-primary);
  font-size: 10px;
  font-weight: 700;
  text-decoration: none;
}

.manage-link .parkly-sprite-icon {
  width: 13px;
}

.facilities-empty {
  display: grid;
  min-height: 360px;
  justify-items: center;
  align-content: center;
  padding: 32px;
  text-align: center;
}

.empty-illustration {
  width: 55px;
  height: 55px;
  margin-bottom: 13px;
}

.empty-illustration .parkly-sprite-icon {
  width: 25px;
}

.facilities-empty h3 {
  margin: 0;
  font-size: 17px;
}

.facilities-empty p {
  max-width: 400px;
  margin: 8px 0 18px;
  color: var(--color-text-muted);
  font-size: 12px;
  line-height: 1.6;
}

.notice-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 13px;
  border: 1px solid rgba(34, 197, 94, .25);
  border-radius: 10px;
  color: var(--color-success);
  background: rgba(34, 197, 94, .08);
  font-size: 11px;
}

.notice-banner .parkly-sprite-icon {
  width: 16px;
}

.notice-banner button {
  margin-left: auto;
  border: 0;
  color: inherit;
  background: transparent;
  font: inherit;
  cursor: pointer;
}

.notice-banner.is-error {
  justify-content: space-between;
  border-color: rgba(220, 38, 38, .25);
  color: var(--color-danger);
  background: var(--color-danger-bg);
}

.facility-skeleton {
  height: 345px;
  border-radius: 15px;
  background: linear-gradient(90deg, var(--color-surface-subtle), var(--color-surface), var(--color-surface-subtle));
  background-size: 200% 100%;
  animation: loading-shimmer 1.4s linear infinite;
}

@keyframes loading-shimmer {
  to { background-position: -200% 0; }
}

.modal-backdrop {
  position: fixed;
  z-index: 100;
  inset: 0;
  display: grid;
  overflow: auto;
  place-items: center;
  padding: 20px;
  background: rgba(15, 23, 42, .55);
}

.facility-modal {
  width: min(100%, 760px);
  max-height: min(92vh, 930px);
  overflow: auto;
  padding: 23px;
  border: 1px solid var(--color-border);
  border-radius: 16px;
  background: var(--color-surface);
  box-shadow: var(--shadow-lg);
}

.modal-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 15px;
  margin-bottom: 18px;
}

.modal-heading h3 {
  margin: 0;
  font-size: 23px;
}

.modal-description {
  margin: 7px 0 0;
  color: var(--color-text-muted);
  font-size: 12px;
  line-height: 1.5;
}

.modal-close {
  width: 32px;
  height: 32px;
  border: 1px solid var(--color-border);
  border-radius: 9px;
  color: var(--color-text-muted);
  background: var(--color-surface);
  font-size: 21px;
  cursor: pointer;
}

.facility-form {
  display: grid;
  gap: 15px;
}

.form-section {
  display: grid;
  gap: 16px;
  padding: 19px;
  border: 1px solid var(--color-border);
  border-radius: 13px;
  background: color-mix(in srgb, var(--color-surface-subtle) 28%, var(--color-surface));
}

.form-section-heading {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--color-border);
}

.form-section-number {
  display: grid;
  width: 30px;
  height: 30px;
  flex: 0 0 30px;
  place-items: center;
  border-radius: 9px;
  color: var(--color-primary);
  background: var(--color-primary-light);
  font-size: 10px;
  font-weight: 800;
}

.form-section-heading h4 {
  margin: 1px 0 0;
  font-size: 15px;
  letter-spacing: -.02em;
}

.form-section-heading p {
  margin: 5px 0 0;
  color: var(--color-text-muted);
  font-size: 12px;
  line-height: 1.5;
}

.form-textarea-field {
  display: grid;
  gap: 7px;
}

.form-label {
  margin: 0;
  color: var(--color-text);
  font-size: 12px;
  font-weight: 600;
}

.form-label span {
  color: var(--color-danger);
}

.optional-label {
  margin-left: 3px;
  color: var(--color-text-subtle) !important;
  font-size: 11px;
  font-weight: 400;
}

.facility-form textarea {
  width: 100%;
  resize: vertical;
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text);
  background: var(--color-surface);
  font: inherit;
  font-size: 13px;
  line-height: 1.5;
  transition: border-color .18s ease, box-shadow .18s ease, background-color .18s ease;
}

.facility-form textarea:hover {
  border-color: var(--color-border-hover);
}

.facility-form textarea:focus {
  outline: 3px solid color-mix(in srgb, var(--color-ring) 28%, transparent);
  border-color: var(--color-border-focus);
}

.form-two-col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.form-select-field {
  display: grid;
  min-width: 0;
  gap: 7px;
}

.form-select-field > span {
  color: var(--color-text);
  font-size: 12px;
  font-weight: 600;
}

.form-select-field select {
  width: 100%;
  height: 42px;
  padding: 0 11px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text);
  background: var(--color-surface);
  font: inherit;
  font-size: 12px;
}

.form-select-field select:focus-visible {
  outline: 3px solid color-mix(in srgb, var(--color-ring) 28%, transparent);
  border-color: var(--color-border-focus);
}

.form-select-field select:disabled {
  color: var(--color-text-subtle);
  background: var(--color-surface-subtle);
}

.location-helper,
.location-error {
  margin: -4px 0 0;
  color: var(--color-text-muted);
  font-size: 11px;
  line-height: 1.5;
}

.location-error {
  color: var(--color-danger);
}

.contact-field {
  max-width: 360px;
}

.vehicle-type-helper,
.vehicle-type-error {
  margin: -4px 0 0;
  font-size: 12px;
  line-height: 1.5;
}

.vehicle-type-helper {
  color: var(--color-text-muted);
}

.vehicle-type-fieldset {
  display: grid;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.vehicle-type-legend {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  clip-path: inset(50%);
}

.vehicle-type-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.vehicle-type-option {
  position: relative;
  display: flex;
  min-width: 0;
  min-height: 60px;
  align-items: center;
  gap: 10px;
  padding: 10px 11px;
  border: 1px solid var(--color-border);
  border-radius: 11px;
  color: var(--color-text);
  background: var(--color-surface);
  cursor: pointer;
  transition: border-color .18s ease, background-color .18s ease, box-shadow .18s ease;
}

.vehicle-type-option:hover {
  border-color: var(--color-border-hover);
}

.vehicle-type-option.is-selected {
  border-color: color-mix(in srgb, var(--color-primary) 55%, var(--color-border));
  background: color-mix(in srgb, var(--color-primary) 7%, var(--color-surface));
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--color-primary) 12%, transparent);
}

.vehicle-type-option:focus-within {
  outline: 3px solid color-mix(in srgb, var(--color-ring) 45%, transparent);
  outline-offset: 2px;
}

.vehicle-type-option input {
  position: absolute;
  z-index: 1;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.vehicle-type-icon {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  place-items: center;
  border-radius: 9px;
  color: var(--color-primary);
  background: var(--color-surface-subtle);
}

.vehicle-type-icon :deep(.parkly-sprite-icon) {
  width: 19px;
  height: 19px;
}

.vehicle-type-name {
  min-width: 0;
  font-size: 12px;
  font-weight: 600;
}

.vehicle-type-check {
  display: grid;
  width: 18px;
  height: 18px;
  flex: 0 0 18px;
  place-items: center;
  margin-left: auto;
  border: 1px solid var(--color-border-hover);
  border-radius: 50%;
  color: var(--color-primary-contrast);
  background: var(--color-surface);
}

.vehicle-type-check :deep(.parkly-sprite-icon) {
  width: 12px;
  height: 12px;
}

.vehicle-type-option.is-selected .vehicle-type-check {
  border-color: var(--color-primary);
  background: var(--color-primary);
}

.vehicle-type-error {
  color: var(--color-danger);
}

.map-picker-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.facility-map-picker {
  display: block;
}

.facility-map-picker :deep(.facility-location-map) {
  width: 100%;
}

.approval-disclaimer {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin: 0;
  padding: 13px 14px;
  border: 1px solid color-mix(in srgb, var(--color-primary) 20%, var(--color-border));
  border-radius: 11px;
  color: var(--color-text-muted);
  background: color-mix(in srgb, var(--color-primary) 6%, var(--color-surface));
  font-size: 12px;
  line-height: 1.55;
}

.approval-disclaimer .parkly-sprite-icon {
  width: 17px;
  flex: 0 0 17px;
  color: var(--color-primary);
}

.approval-disclaimer p {
  margin: 0;
}

.preview-save-note {
  margin: 0;
  color: color-mix(in srgb, #b45309 76%, var(--color-text));
  font-size: 11px;
  line-height: 1.5;
}

.form-error {
  margin-bottom: 15px;
  padding: 12px 14px;
  border: 1px solid var(--color-danger-border);
  border-left: 4px solid var(--color-danger);
  border-radius: 9px;
  color: var(--color-danger);
  background: var(--color-danger-bg);
  font-size: 12px;
  line-height: 1.5;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 9px;
  padding-top: 15px;
  border-top: 1px solid var(--color-border);
}

.modal-actions :deep(.parkly-button) {
  min-width: 118px;
}

.facility-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
  color: var(--color-text-muted);
  font-size: 12px;
}

.facility-pagination > div {
  display: flex;
  gap: 8px;
}

@media (max-width: 700px) {
  .facility-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .preview-data-banner {
    align-items: flex-start;
    flex-direction: column;
    gap: 5px;
  }
}

@media (max-width: 640px) {
  .modal-backdrop {
    padding: 12px;
  }

  .facility-modal {
    max-height: 94vh;
    max-height: 94dvh;
  }

  .form-two-col {
    grid-template-columns: 1fr;
  }

  .vehicle-type-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .contact-field {
    max-width: none;
  }
}

@media (max-width: 480px) {
  .page-heading-row {
    align-items: flex-start;
  }

  .page-heading-row :deep(.parkly-button) {
    padding-inline: 11px;
    font-size: 10px;
  }

  .modal-backdrop {
    padding: 8px;
  }

  .facility-modal {
    max-height: 96vh;
    max-height: 96dvh;
    padding: 14px;
  }

  .form-section {
    gap: 14px;
    padding: 14px;
  }

  .form-section-heading {
    gap: 9px;
    padding-bottom: 12px;
  }

  .form-section-heading p {
    font-size: 11px;
  }

  .vehicle-type-option {
    gap: 8px;
    padding: 9px;
  }

  .vehicle-type-icon {
    width: 30px;
    height: 30px;
    flex-basis: 30px;
  }

  .modal-actions :deep(.parkly-button) {
    min-width: 0;
    flex: 1;
  }

  .facility-actions {
    align-items: flex-start;
    flex-direction: column;
  }

  .facility-pagination {
    align-items: flex-start;
    flex-direction: column;
  }
}

@media (max-width: 360px) {
  .vehicle-type-grid {
    grid-template-columns: 1fr;
  }
}
</style>
