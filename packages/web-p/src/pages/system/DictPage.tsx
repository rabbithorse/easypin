import { useState } from 'react'
import {
  ModalForm,
  ProFormText,
  ProFormDigit,
  ProFormSelect,
} from '@ant-design/pro-components'
import {
  Card,
  Table,
  Button,
  Space,
  Tag,
  Popconfirm,
  message,
  Typography,
  Select,
  Input,
  Row,
  Col,
  Tabs,
} from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'

const { Title, Text } = Typography

interface DictItem {
  id: number
  type: string
  typeLabel: string
  key: string
  value: string
  sortOrder: number
  remark?: string
  enabled: boolean
}

const DICT_TYPE_OPTIONS = [
  { value: 'disabilityType', label: '残疾类型' },
  { value: 'disabilityGrade', label: '残疾等级' },
  { value: 'education', label: '学历要求' },
  { value: 'workExperience', label: '工作经验' },
  { value: 'salaryRange', label: '薪资范围' },
  { value: 'industry', label: '行业分类' },
  { value: 'companyScale', label: '企业规模' },
  { value: 'jobCategory', label: '职位类别' },
  { value: 'province', label: '省份' },
  { value: 'city', label: '城市' },
  { value: 'certStatus', label: '证件状态' },
  { value: 'auditStatus', label: '审核状态' },
]

const TYPE_LABEL_MAP: Record<string, string> = Object.fromEntries(
  DICT_TYPE_OPTIONS.map((o) => [o.value, o.label])
)

const MOCK_DICT_ITEMS: DictItem[] = [
  // disabilityType
  { id: 1, type: 'disabilityType', typeLabel: '残疾类型', key: 'limb', value: '肢体残疾', sortOrder: 1, enabled: true },
  { id: 2, type: 'disabilityType', typeLabel: '残疾类型', key: 'vision', value: '视力残疾', sortOrder: 2, enabled: true },
  { id: 3, type: 'disabilityType', typeLabel: '残疾类型', key: 'hearing', value: '听力残疾', sortOrder: 3, enabled: true },
  { id: 4, type: 'disabilityType', typeLabel: '残疾类型', key: 'intellectual', value: '智力残疾', sortOrder: 4, enabled: true },
  { id: 5, type: 'disabilityType', typeLabel: '残疾类型', key: 'psychiatric', value: '精神残疾', sortOrder: 5, enabled: true },
  { id: 6, type: 'disabilityType', typeLabel: '残疾类型', key: 'speech', value: '言语残疾', sortOrder: 6, enabled: true },
  { id: 7, type: 'disabilityType', typeLabel: '残疾类型', key: 'multiple', value: '多重残疾', sortOrder: 7, enabled: true },

  // disabilityGrade
  { id: 10, type: 'disabilityGrade', typeLabel: '残疾等级', key: '1', value: '一级（极重度）', sortOrder: 1, enabled: true },
  { id: 11, type: 'disabilityGrade', typeLabel: '残疾等级', key: '2', value: '二级（重度）', sortOrder: 2, enabled: true },
  { id: 12, type: 'disabilityGrade', typeLabel: '残疾等级', key: '3', value: '三级（中度）', sortOrder: 3, enabled: true },
  { id: 13, type: 'disabilityGrade', typeLabel: '残疾等级', key: '4', value: '四级（轻度）', sortOrder: 4, enabled: true },

  // education
  { id: 20, type: 'education', typeLabel: '学历要求', key: 'primary', value: '小学及以下', sortOrder: 1, enabled: true },
  { id: 21, type: 'education', typeLabel: '学历要求', key: 'middle', value: '初中', sortOrder: 2, enabled: true },
  { id: 22, type: 'education', typeLabel: '学历要求', key: 'high', value: '高中/中专', sortOrder: 3, enabled: true },
  { id: 23, type: 'education', typeLabel: '学历要求', key: 'college', value: '大专', sortOrder: 4, enabled: true },
  { id: 24, type: 'education', typeLabel: '学历要求', key: 'bachelor', value: '本科', sortOrder: 5, enabled: true },
  { id: 25, type: 'education', typeLabel: '学历要求', key: 'master', value: '硕士及以上', sortOrder: 6, enabled: true },

  // workExperience
  { id: 30, type: 'workExperience', typeLabel: '工作经验', key: 'fresh', value: '应届生/无经验', sortOrder: 1, enabled: true },
  { id: 31, type: 'workExperience', typeLabel: '工作经验', key: '1year', value: '1年以下', sortOrder: 2, enabled: true },
  { id: 32, type: 'workExperience', typeLabel: '工作经验', key: '1_3year', value: '1-3年', sortOrder: 3, enabled: true },
  { id: 33, type: 'workExperience', typeLabel: '工作经验', key: '3_5year', value: '3-5年', sortOrder: 4, enabled: true },
  { id: 34, type: 'workExperience', typeLabel: '工作经验', key: '5year+', value: '5年以上', sortOrder: 5, enabled: true },

  // industry
  { id: 40, type: 'industry', typeLabel: '行业分类', key: 'internet', value: '互联网/IT', sortOrder: 1, enabled: true },
  { id: 41, type: 'industry', typeLabel: '行业分类', key: 'manufacturing', value: '制造业', sortOrder: 2, enabled: true },
  { id: 42, type: 'industry', typeLabel: '行业分类', key: 'finance', value: '金融业', sortOrder: 3, enabled: true },
  { id: 43, type: 'industry', typeLabel: '行业分类', key: 'education', value: '教育培训', sortOrder: 4, enabled: true },
  { id: 44, type: 'industry', typeLabel: '行业分类', key: 'medical', value: '医疗健康', sortOrder: 5, enabled: true },
  { id: 45, type: 'industry', typeLabel: '行业分类', key: 'service', value: '生活服务', sortOrder: 6, enabled: true },
  { id: 46, type: 'industry', typeLabel: '行业分类', key: 'retail', value: '零售商超', sortOrder: 7, enabled: true },

  // companyScale
  { id: 50, type: 'companyScale', typeLabel: '企业规模', key: 'micro', value: '20人以下', sortOrder: 1, enabled: true },
  { id: 51, type: 'companyScale', typeLabel: '企业规模', key: 'small', value: '20-99人', sortOrder: 2, enabled: true },
  { id: 52, type: 'companyScale', typeLabel: '企业规模', key: 'medium', value: '100-499人', sortOrder: 3, enabled: true },
  { id: 53, type: 'companyScale', typeLabel: '企业规模', key: 'large', value: '500-999人', sortOrder: 4, enabled: true },
  { id: 54, type: 'companyScale', typeLabel: '企业规模', key: 'xlarge', value: '1000人以上', sortOrder: 5, enabled: true },
]

export default function DictPage() {
  const [items, setItems] = useState<DictItem[]>(MOCK_DICT_ITEMS)
  const [selectedType, setSelectedType] = useState<string>('disabilityType')
  const [editItem, setEditItem] = useState<DictItem | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [searchText, setSearchText] = useState('')

  const filteredItems = items.filter(
    (item) =>
      item.type === selectedType &&
      (!searchText ||
        item.key.includes(searchText) ||
        item.value.includes(searchText))
  )

  const handleDelete = (id: number) => {
    setItems((prev) => prev.filter((i) => i.id !== id))
    message.success('已删除')
  }

  const handleToggle = (id: number) => {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, enabled: !i.enabled } : i))
    )
    message.success('状态已更新')
  }

  const typeItemCount = (type: string) => items.filter((i) => i.type === type).length

  const columns: ColumnsType<DictItem> = [
    {
      title: '排序',
      dataIndex: 'sortOrder',
      width: 70,
      align: 'center',
      sorter: (a, b) => a.sortOrder - b.sortOrder,
      defaultSortOrder: 'ascend',
    },
    {
      title: '键（Key）',
      dataIndex: 'key',
      width: 160,
      render: (val: string) => (
        <Text code style={{ fontSize: 13 }}>{val}</Text>
      ),
    },
    {
      title: '值（显示名称）',
      dataIndex: 'value',
      render: (val: string) => <span style={{ fontWeight: 500 }}>{val}</span>,
    },
    {
      title: '备注',
      dataIndex: 'remark',
      render: (val?: string) => val || '-',
    },
    {
      title: '状态',
      dataIndex: 'enabled',
      width: 80,
      render: (enabled: boolean) => (
        <Tag color={enabled ? 'success' : 'default'}>
          {enabled ? '启用' : '禁用'}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_, record: DictItem) => (
        <Space>
          <Button
            size="small"
            type="link"
            icon={<EditOutlined />}
            onClick={() => { setEditItem(record); setModalOpen(true) }}
          >
            编辑
          </Button>
          <Button
            size="small"
            type="link"
            onClick={() => handleToggle(record.id)}
          >
            {record.enabled ? '禁用' : '启用'}
          </Button>
          <Popconfirm title="确认删除此字典项？" onConfirm={() => handleDelete(record.id)}>
            <Button size="small" type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>数据字典</Title>
      </div>

      <Row gutter={16}>
        {/* Type List */}
        <Col span={5}>
          <Card title="字典类型" bodyStyle={{ padding: '8px 0' }}>
            {DICT_TYPE_OPTIONS.map((opt) => (
              <div
                key={opt.value}
                onClick={() => { setSelectedType(opt.value); setSearchText('') }}
                style={{
                  padding: '10px 16px',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: selectedType === opt.value ? '#e6f4ff' : undefined,
                  borderLeft: selectedType === opt.value ? '3px solid #1677ff' : '3px solid transparent',
                  transition: 'all 0.15s',
                }}
              >
                <span style={{ fontWeight: selectedType === opt.value ? 500 : undefined }}>
                  {opt.label}
                </span>
                <Tag style={{ margin: 0 }}>{typeItemCount(opt.value)}</Tag>
              </div>
            ))}
          </Card>
        </Col>

        {/* Dict Items */}
        <Col span={19}>
          <Card
            title={
              <Space>
                <span>{TYPE_LABEL_MAP[selectedType] || selectedType}</span>
                <Text type="secondary" style={{ fontSize: 13 }}>
                  共 {filteredItems.length} 项
                </Text>
              </Space>
            }
            extra={
              <Space>
                <Input
                  prefix={<SearchOutlined />}
                  placeholder="搜索键或值"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  style={{ width: 180 }}
                  allowClear
                />
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => { setEditItem(null); setModalOpen(true) }}
                >
                  新增字典项
                </Button>
              </Space>
            }
          >
            <Table<DictItem>
              columns={columns}
              dataSource={filteredItems}
              rowKey="id"
              size="middle"
              pagination={{ pageSize: 15, showQuickJumper: true }}
            />
          </Card>
        </Col>
      </Row>

      <ModalForm
        title={editItem ? '编辑字典项' : `新增字典项（${TYPE_LABEL_MAP[selectedType]}）`}
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open)
          if (!open) setEditItem(null)
        }}
        initialValues={
          editItem ?? {
            type: selectedType,
            sortOrder: filteredItems.length + 1,
            enabled: true,
          }
        }
        onFinish={async (values) => {
          if (editItem) {
            setItems((prev) =>
              prev.map((i) => (i.id === editItem.id ? { ...i, ...values, typeLabel: TYPE_LABEL_MAP[values.type] || values.type } : i))
            )
            message.success('已更新')
          } else {
            const newItem: DictItem = {
              id: Date.now(),
              typeLabel: TYPE_LABEL_MAP[values.type] || values.type,
              ...values,
              enabled: true,
            }
            setItems((prev) => [...prev, newItem])
            message.success('已新增')
          }
          return true
        }}
        modalProps={{ destroyOnClose: true, width: 520 }}
      >
        <ProFormSelect
          name="type"
          label="字典类型"
          rules={[{ required: true }]}
          options={DICT_TYPE_OPTIONS}
          disabled={!!editItem}
        />
        <ProFormText
          name="key"
          label="键（Key）"
          rules={[{ required: true, message: '请输入键' }, { pattern: /^[a-zA-Z0-9_+\-]+$/, message: '只允许字母、数字、下划线和连字符' }]}
          placeholder="如：limb、bachelor、1_3year"
          extra="作为代码中的枚举值，建议使用英文小写+下划线"
        />
        <ProFormText
          name="value"
          label="显示名称（Value）"
          rules={[{ required: true, message: '请输入显示名称' }]}
          placeholder="如：肢体残疾、本科、1-3年"
        />
        <ProFormDigit
          name="sortOrder"
          label="排序"
          min={1}
          fieldProps={{ precision: 0 }}
        />
        <ProFormText
          name="remark"
          label="备注"
          placeholder="可选，填写额外说明"
        />
      </ModalForm>
    </div>
  )
}
