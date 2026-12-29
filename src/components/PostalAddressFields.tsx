import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { POSTAL_COUNTRIES, type PostalAddress } from "@/types/invoice"

interface Props {
  idPrefix: string
  address: PostalAddress
  onChange: (address: PostalAddress) => void
}

export function PostalAddressFields({ idPrefix, address, onChange }: Props) {
  function field(key: Exclude<keyof PostalAddress, "country">, label: string, placeholder: string) {
    const id = `${idPrefix}-${key}`
    return (
      <div className="space-y-1.5">
        <Label htmlFor={id}>{label}</Label>
        <Input id={id} value={address[key]} onChange={(e) => onChange({ ...address, [key]: e.target.value })} placeholder={placeholder} />
      </div>
    )
  }

  return (
    <>
      <div className="grid grid-cols-[1fr_72px] gap-2">
        {field("street", "Rue", "Rue du Lac")}
        {field("buildingNumber", "N°", "5")}
      </div>
      <div className="grid grid-cols-[84px_1fr] gap-2">
        {field("zip", "NPA", "1003")}
        {field("city", "Localité", "Lausanne")}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-country`}>Pays</Label>
        <Select value={address.country} onValueChange={(country) => onChange({ ...address, country })}>
          <SelectTrigger id={`${idPrefix}-country`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(POSTAL_COUNTRIES).map(([code, name]) => (
              <SelectItem key={code} value={code}>{name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </>
  )
}
