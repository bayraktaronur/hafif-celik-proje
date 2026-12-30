# encoding: UTF-8
# Kayıtlı ayarların yeni varsayılanlarla birleşmesi; SketchUp yerine küçük bir taklit kullanılır.
require 'json'
require 'base64'
module Sketchup
  class Group;end;class Face;end;class ComponentInstance;end
  STORE={}
  def self.read_default(d,k,v=nil) STORE.fetch([d,k],v) end
  def self.write_default(d,k,v) STORE[[d,k]]=v end
end
def file_loaded?(*) true end
def file_loaded(*) end
require_relative 'prefabrikten_karkas/panel_core'
require_relative 'prefabrikten_karkas/workflow'
K=Prefabrikten::Karkas
def ok(v,m) raise m unless v end
def put(kind,h) Sketchup.write_default(K::DICT,"ayar_#{kind}",Base64.strict_encode64(JSON.generate(h))) end
ok(K.settings_for('floor').values_at('density','outer')==%w[sik betopan16],'döşeme varsayılanı')
put('floor',{'density'=>'seyrek','outer'=>'betopan','web'=>150});s=K.settings_for('floor')
ok(s.values_at('density','outer','web')==['sik','betopan16',150],"0.7.0 kaydı #{s}")
put('floor',{'density'=>'seyrek','outer'=>'osb','web'=>150,'surum'=>2});s=K.settings_for('floor')
ok(s.values_at('density','outer','web')==['sik','osb',150],"0.7.1 kaydı #{s}")
K.save_settings('floor',s.merge('density'=>'seyrek'))
ok(K.settings_for('floor')['density']=='seyrek','kullanıcının yeni seçimi korunmalı')
put('wall',{'density'=>'sik','header'=>'single','web'=>80});s=K.settings_for('wall')
ok(s.values_at('density','header','web')==['sik','truss',80],"duvar kaydı #{s}")
ok(K.settings_for('roof')['density']=='seyrek','çatı değişmemeli')
puts 'PASS: kayıtlı ayarlar ve döşeme varsayılanı.'
