# encoding: UTF-8
require 'sketchup.rb'
require 'extensions.rb'
unless file_loaded?(__FILE__)
  ext = SketchupExtension.new('Prefabrikten Karkas', 'prefabrikten_karkas/main')
  ext.description = 'Duvar, çatı ve döşeme gruplarından hafif çelik karkas taslağı'
  ext.version = '0.7.2'
  ext.creator = 'Prefabrikten'
  Sketchup.register_extension(ext, true)
  file_loaded(__FILE__)
end
