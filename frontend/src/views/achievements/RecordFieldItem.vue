<script setup>
/* 单条记录表单字段的渲染；父组件按「核心字段 / 更多信息」两处复用。
   只负责展示与双向绑定，字段定义仍来自 AcademicRecordListView 的 configs。 */
defineProps({
  field: { type: Object, required: true },
  form: { type: Object, required: true },
  /* 必填校验的红字提示，由父组件在提交时填入 */
  error: { type: String, default: '' }
})
</script>

<template>
  <el-form-item
    v-if="!field.visibleWhen || field.visibleWhen(form)"
    :label="field.label"
    :required="field.required"
    :error="error"
  >
    <el-date-picker
      v-if="field.type === 'date'"
      v-model="form[field.key]"
      type="date"
      value-format="YYYY-MM-DD"
      placeholder="选择日期"
    />
    <el-input-number
      v-else-if="field.type === 'number'"
      v-model="form[field.key]"
      :min="0"
      :precision="field.precision ?? 0"
      :step="field.step ?? 1"
      controls-position="right"
    />
    <el-select
      v-else-if="field.type === 'select'"
      v-model="form[field.key]"
      placeholder="请选择"
    >
      <el-option
        v-for="option in field.options"
        :key="option.value"
        :label="option.label"
        :value="option.value"
      />
    </el-select>
    <el-input
      v-else-if="field.type === 'textarea'"
      v-model="form[field.key]"
      type="textarea"
      :rows="field.rows ?? 4"
    />
    <el-input v-else v-model="form[field.key]" />
  </el-form-item>
</template>
