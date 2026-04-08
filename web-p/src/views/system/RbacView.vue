<script setup lang="ts">
import { ref, reactive, onMounted, watch } from 'vue'
import {
  getRoles, createRole, deleteRole,
  getPermissions, getRolePermissions, setRolePermissions,
  getAdmins, createAdmin, deleteAdmin, updateAdmin
} from '@/api/system'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance } from 'element-plus'

// Roles
import { Plus } from '@element-plus/icons-vue'
const roles = ref<any[]>([])
const rolesLoading = ref(false)
const selectedRole = ref<any>(null)
const rolePermIds = ref<string[]>([])
const permTree = ref<any[]>([])
const permLoading = ref(false)

// Admin users
const admins = ref<any[]>([])
const adminLoading = ref(false)

// Create role dialog
const roleDialogVisible = ref(false)
const roleForm = reactive({ name: '', description: '' })
const roleFormLoading = ref(false)

// Create admin dialog
const adminDialogVisible = ref(false)
const adminFormRef = ref<FormInstance>()
const adminForm = reactive({
  username: '',
  password: '',
  name: '',
  role_id: '',
})
const adminFormLoading = ref(false)

const adminRules = {
  username: [{ required: true, message: '请输入用户名' }],
  password: [{ required: true, message: '请输入密码' }, { min: 6, message: '密码至少6位' }],
  name: [{ required: true, message: '请输入姓名' }],
}

async function loadRoles() {
  rolesLoading.value = true
  try {
    const res: any = await getRoles()
    roles.value = res?.items ?? res ?? []
  } catch {
    roles.value = []
  } finally {
    rolesLoading.value = false
  }
}

async function loadPermissions() {
  try {
    const res: any = await getPermissions()
    // Group by resource
    const raw: any[] = res?.items ?? res ?? []
    const groups: Record<string, any> = {}
    for (const perm of raw) {
      const resource = perm.resource ?? '其他'
      if (!groups[resource]) {
        groups[resource] = { label: resource, id: `group_${resource}`, children: [] }
      }
      groups[resource].children.push({ label: `${perm.action} - ${perm.description ?? perm.code}`, id: perm.id })
    }
    permTree.value = Object.values(groups)
  } catch {
    permTree.value = []
  }
}

async function selectRole(role: any) {
  selectedRole.value = role
  permLoading.value = true
  try {
    const res: any = await getRolePermissions(role.id)
    rolePermIds.value = (res?.permission_ids ?? res ?? []).map((p: any) => typeof p === 'string' ? p : p.id)
  } catch {
    rolePermIds.value = []
  } finally {
    permLoading.value = false
  }
}

async function savePermissions() {
  if (!selectedRole.value) return
  try {
    await setRolePermissions(selectedRole.value.id, rolePermIds.value)
    ElMessage.success('权限保存成功')
  } catch {}
}

async function handleDeleteRole(role: any) {
  try {
    await ElMessageBox.confirm(`确认删除角色「${role.name}」？`, '确认', { type: 'warning' })
    await deleteRole(role.id)
    ElMessage.success('删除成功')
    if (selectedRole.value?.id === role.id) selectedRole.value = null
    loadRoles()
  } catch {}
}

async function submitCreateRole() {
  if (!roleForm.name.trim()) {
    ElMessage.warning('请输入角色名称')
    return
  }
  roleFormLoading.value = true
  try {
    await createRole(roleForm)
    ElMessage.success('创建成功')
    roleDialogVisible.value = false
    roleForm.name = ''
    roleForm.description = ''
    loadRoles()
  } finally {
    roleFormLoading.value = false
  }
}

async function loadAdmins() {
  adminLoading.value = true
  try {
    const res: any = await getAdmins({ page_size: 100 })
    admins.value = res?.items ?? res ?? []
  } catch {
    admins.value = []
  } finally {
    adminLoading.value = false
  }
}

async function submitCreateAdmin() {
  if (!adminFormRef.value) return
  const valid = await adminFormRef.value.validate().catch(() => false)
  if (!valid) return

  adminFormLoading.value = true
  try {
    await createAdmin(adminForm)
    ElMessage.success('管理员创建成功')
    adminDialogVisible.value = false
    Object.assign(adminForm, { username: '', password: '', name: '', role_id: '' })
    loadAdmins()
  } finally {
    adminFormLoading.value = false
  }
}

async function handleDeleteAdmin(admin: any) {
  try {
    await ElMessageBox.confirm(`确认删除管理员「${admin.name}」？`, '确认', { type: 'warning' })
    await deleteAdmin(admin.id)
    ElMessage.success('删除成功')
    loadAdmins()
  } catch {}
}

async function handleRoleChange(admin: any, roleId: string) {
  try {
    await updateAdmin(admin.id, { role_id: roleId })
    ElMessage.success('角色已更新')
  } catch {}
}

onMounted(() => {
  loadRoles()
  loadPermissions()
  loadAdmins()
})
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">角色权限管理</span>
    </div>

    <el-row :gutter="16" style="margin-bottom: 16px">
      <!-- Role List -->
      <el-col :span="6">
        <el-card shadow="never">
          <template #header>
            <div style="display: flex; justify-content: space-between; align-items: center">
              <span style="font-weight: 600">角色列表</span>
              <el-button type="primary" size="small" :icon="Plus" @click="roleDialogVisible = true">新建角色</el-button>
            </div>
          </template>
          <div v-loading="rolesLoading">
            <div
              v-for="role in roles"
              :key="role.id"
              :class="['role-item', { active: selectedRole?.id === role.id }]"
              @click="selectRole(role)"
            >
              <div>
                <div style="font-weight: 500">{{ role.name }}</div>
                <div style="font-size: 11px; color: #aaa">{{ role.description }}</div>
              </div>
              <el-button
                v-if="!role.is_system"
                size="small"
                link
                type="danger"
                @click.stop="handleDeleteRole(role)"
              >删除</el-button>
            </div>
            <el-empty v-if="!roles.length" description="暂无角色" :image-size="40" />
          </div>
        </el-card>
      </el-col>

      <!-- Permission Tree -->
      <el-col :span="18">
        <el-card shadow="never">
          <template #header>
            <div style="display: flex; justify-content: space-between; align-items: center">
              <span style="font-weight: 600">
                {{ selectedRole ? `「${selectedRole.name}」权限配置` : '请选择角色' }}
              </span>
              <el-button
                v-if="selectedRole"
                type="primary"
                size="small"
                @click="savePermissions"
              >保存权限</el-button>
            </div>
          </template>
          <div v-if="selectedRole" v-loading="permLoading">
            <el-tree
              :data="permTree"
              show-checkbox
              node-key="id"
              :default-checked-keys="rolePermIds"
              :props="{ label: 'label', children: 'children' }"
              @check="(_: any, data: any) => { rolePermIds = data.checkedKeys.filter((k: string) => !k.startsWith('group_')) }"
              style="max-height: 400px; overflow-y: auto"
            />
          </div>
          <el-empty v-else description="请先选择一个角色" :image-size="60" />
        </el-card>
      </el-col>
    </el-row>

    <!-- Admin User List -->
    <el-card shadow="never">
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center">
          <span style="font-weight: 600">管理员账号</span>
          <el-button type="primary" size="small" :icon="Plus" @click="adminDialogVisible = true">新建管理员</el-button>
        </div>
      </template>
      <el-table :data="admins" v-loading="adminLoading" border stripe>
        <el-table-column prop="username" label="用户名" width="130" />
        <el-table-column prop="name" label="姓名" width="120" />
        <el-table-column label="角色" width="200">
          <template #default="{ row }">
            <el-select
              :model-value="row.role_id"
              size="small"
              style="width: 100%"
              @change="(v: string) => handleRoleChange(row, v)"
            >
              <el-option
                v-for="role in roles"
                :key="role.id"
                :label="role.name"
                :value="role.id"
              />
            </el-select>
          </template>
        </el-table-column>
        <el-table-column label="超级管理员" width="110">
          <template #default="{ row }">
            <el-tag :type="row.is_super ? 'warning' : 'info'" size="small">
              {{ row.is_super ? '是' : '否' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="last_login" label="最后登录" width="150">
          <template #default="{ row }">
            {{ row.last_login ? new Date(row.last_login).toLocaleString('zh-CN') : '从未登录' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="80" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="!row.is_super"
              size="small"
              link
              type="danger"
              @click="handleDeleteAdmin(row)"
            >删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Create Role Dialog -->
    <el-dialog v-model="roleDialogVisible" title="新建角色" width="400px">
      <el-form label-width="80px">
        <el-form-item label="角色名称" required>
          <el-input v-model="roleForm.name" placeholder="如：运营专员" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="roleForm.description" placeholder="角色描述..." />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="roleDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="roleFormLoading" @click="submitCreateRole">创建</el-button>
      </template>
    </el-dialog>

    <!-- Create Admin Dialog -->
    <el-dialog v-model="adminDialogVisible" title="新建管理员" width="480px">
      <el-form ref="adminFormRef" :model="adminForm" :rules="adminRules" label-width="90px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="adminForm.username" placeholder="登录用户名" />
        </el-form-item>
        <el-form-item label="初始密码" prop="password">
          <el-input v-model="adminForm.password" type="password" placeholder="至少6位" show-password />
        </el-form-item>
        <el-form-item label="姓名" prop="name">
          <el-input v-model="adminForm.name" placeholder="真实姓名" />
        </el-form-item>
        <el-form-item label="分配角色">
          <el-select v-model="adminForm.role_id" placeholder="选择角色" style="width: 100%">
            <el-option
              v-for="role in roles"
              :key="role.id"
              :label="role.name"
              :value="role.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="adminDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="adminFormLoading" @click="submitCreateAdmin">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>



<style scoped>
.role-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.2s;
  margin-bottom: 4px;
}
.role-item:hover {
  background: #f5f7fa;
}
.role-item.active {
  background: #ecf5ff;
}
</style>
